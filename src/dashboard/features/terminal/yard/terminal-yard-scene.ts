/**
 * 3D yard for any terminal, built from that terminal's own data (no hand-made model, no Mapbox):
 * USGS aerial imagery of the terminal as the ground, its geofence as the fence, your containers
 * stacked inside the fence, your trucks at their live GPS positions and the vessels at its berths
 * (AIS). Everything is in metres on a local plane centred on the terminal (x east, z south).
 */
import * as THREE from 'three-r128';
import { OrbitControls } from 'three-r128/examples/jsm/controls/OrbitControls';

export type Fence =
  | { type: 'circle'; latitude: number; longitude: number; radius: number }
  | { type: 'polygon'; points: Array<{ latitude: number; longitude: number }> };

export interface SceneContainer {
  jobId: string;
  containerNumber: string;
  color: number;
}

export interface SceneTruck {
  jobId: string;
  label: string;
  color: number;
  stage: 'inbound' | 'in_terminal' | 'departed';
  position: { lat: number; lng: number; heading: number | null } | null;
}

export interface SceneVessel {
  id: string;
  name: string;
  lat: number;
  lng: number;
  heading: number | null;
}

export interface TerminalYardModel {
  center: { lat: number; lng: number };
  fence: Fence | null;
  containers: SceneContainer[];
  trucks: SceneTruck[];
  vessels: SceneVessel[];
}

export type YardPick = { kind: 'container' | 'truck'; jobId: string } | null;

export interface TerminalYardHandle {
  setModel(model: TerminalYardModel): void;
  /** Fly to a container (or truck) of this job and select it; false when not shown. */
  focus(jobId: string): boolean;
  select(pick: YardPick): void;
  view(kind: 'top' | '3d'): void;
  zoom(factor: number): void;
  destroy(): void;
}

/** USGS National Map imagery (public domain, US coverage), as used by the APM design. */
const USGS_TILE = (z: number, x: number, y: number) =>
  `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`;

const M_PER_DEG_LAT = 110_540;
const CONTAINER = { l: 12.2, h: 2.6, w: 2.44 };
const SELECT_COLOR = 0xff6a1a;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seeded(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function inside(p: THREE.Vector2, poly: THREE.Vector2[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      c = !c;
  }
  return c;
}

const lon2tile = (lng: number, z: number) => ((lng + 180) / 360) * 2 ** z;
const lat2tile = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
};
const tile2lon = (x: number, z: number) => (x / 2 ** z) * 360 - 180;
const tile2lat = (y: number, z: number) => {
  const n = Math.PI - (2 * Math.PI * y) / 2 ** z;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

export function mountTerminalYard(
  root: HTMLElement,
  onPick: (pick: YardPick) => void,
): TerminalYardHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.domElement.style.cssText =
    'display:block;width:100%;height:100%;outline:none';
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1118);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 30_000);
  camera.position.set(0, 900, 900);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = 1.45;
  // USGS imagery stops at zoom 16 (~2 m/px): closer than this it only gets blurry.
  controls.minDistance = 120;
  controls.maxDistance = 6000;
  controls.screenSpacePanning = false;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(600, 1200, 400);
  scene.add(sun);

  // Base: dark ground under everything (outside the imagery).
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(40_000, 40_000),
    new THREE.MeshBasicMaterial({ color: 0x18222c }),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.5;
  scene.add(base);

  const world = new THREE.Group(); // imagery + fence (rebuilt when the terminal changes)
  const items = new THREE.Group(); // containers, pins, trucks, vessels (rebuilt every update)
  scene.add(world, items);
  const pickables: THREE.Object3D[] = [];

  // Shared geometry/materials.
  const geoms = {
    box: new THREE.BoxGeometry(CONTAINER.w, CONTAINER.h, CONTAINER.l),
    pinHead: new THREE.SphereGeometry(4, 18, 12),
    pinStem: new THREE.CylinderGeometry(0.5, 0.5, 22, 8),
    chassis: new THREE.BoxGeometry(2.5, 1, 12),
    cab: new THREE.BoxGeometry(2.5, 3, 3),
    hull: new THREE.BoxGeometry(40, 14, 280),
    bridge: new THREE.BoxGeometry(36, 18, 22),
  };
  const mats = new Map<string, THREE.Material>();
  const mat = (key: string, make: () => THREE.Material) => {
    if (!mats.has(key)) mats.set(key, make());
    return mats.get(key)!;
  };
  const basic = (hex: number) =>
    mat(`b${hex}`, () => new THREE.MeshBasicMaterial({ color: hex }));
  const std = (hex: number) =>
    mat(
      `s${hex}`,
      () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 }),
    );

  let origin = { lat: 0, lng: 0 };
  let mPerDegLng = 111_320;
  const toXZ = (lat: number, lng: number) =>
    new THREE.Vector3(
      (lng - origin.lng) * mPerDegLng,
      0,
      -(lat - origin.lat) * M_PER_DEG_LAT,
    );

  let fencePoly: THREE.Vector2[] = [];
  let yardAngle = 0;
  let terminalKey = '';
  let imageryTexture: THREE.CanvasTexture | null = null;
  const selectBox = new THREE.Mesh(
    new THREE.BoxGeometry(CONTAINER.w + 1.2, CONTAINER.h + 1.2, CONTAINER.l + 1.2),
    new THREE.MeshBasicMaterial({ color: SELECT_COLOR, wireframe: true }),
  );
  selectBox.visible = false;
  scene.add(selectBox);

  const objects = new Map<
    string,
    { obj: THREE.Object3D; kind: 'container' | 'truck' }
  >();
  let selected: YardPick = null;
  const camGoal: { target: THREE.Vector3; dist: number } | null = null;
  let flyTo: { target: THREE.Vector3; dist: number } | null = camGoal;

  function buildWorld(model: TerminalYardModel) {
    world.clear();
    imageryTexture?.dispose();
    imageryTexture = null;
    origin = model.center;
    mPerDegLng = 111_320 * Math.cos((origin.lat * Math.PI) / 180);

    // Fence polygon in metres.
    const f = model.fence;
    if (f?.type === 'polygon' && f.points.length >= 3) {
      fencePoly = f.points.map((p) => {
        const v = toXZ(p.latitude, p.longitude);
        return new THREE.Vector2(v.x, v.z);
      });
    } else {
      const c =
        f?.type === 'circle' ? toXZ(f.latitude, f.longitude) : new THREE.Vector3();
      const r = f?.type === 'circle' ? f.radius : 450;
      fencePoly = Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        return new THREE.Vector2(c.x + r * Math.cos(a), c.z + r * Math.sin(a));
      });
    }
    // Yard axis: the longest fence edge (stacks line up with it).
    let longest = 0;
    yardAngle = 0;
    for (let i = 0; i < fencePoly.length; i++) {
      const a = fencePoly[i]!;
      const b = fencePoly[(i + 1) % fencePoly.length]!;
      const len = a.distanceTo(b);
      if (len > longest) {
        longest = len;
        yardAngle = Math.atan2(b.y - a.y, b.x - a.x);
      }
    }
    if (f?.type !== 'polygon') yardAngle = 0;

    // Fence: thin orange wall along the boundary.
    const fenceMat = basic(0xf97316);
    for (let i = 0; i < fencePoly.length; i++) {
      const a = fencePoly[i]!;
      const b = fencePoly[(i + 1) % fencePoly.length]!;
      const len = a.distanceTo(b);
      if (len < 0.5) continue;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 3, 1.5), fenceMat);
      seg.position.set((a.x + b.x) / 2, 1.5, (a.y + b.y) / 2);
      seg.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x);
      world.add(seg);
    }

    // Imagery: USGS tiles covering the fence plus a margin, stitched on a canvas.
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of fencePoly) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.y);
      maxZ = Math.max(maxZ, p.y);
    }
    const margin = Math.max(400, (maxX - minX + maxZ - minZ) * 0.35);
    const latN = origin.lat + -(minZ - margin) / M_PER_DEG_LAT;
    const latS = origin.lat + -(maxZ + margin) / M_PER_DEG_LAT;
    const lngW = origin.lng + (minX - margin) / mPerDegLng;
    const lngE = origin.lng + (maxX + margin) / mPerDegLng;
    const span = Math.max(maxX - minX, maxZ - minZ) + margin * 2;
    const z = span > 5000 ? 14 : span > 2500 ? 15 : 16;
    const x0 = Math.floor(lon2tile(lngW, z));
    const x1 = Math.floor(lon2tile(lngE, z));
    const y0 = Math.floor(lat2tile(latN, z));
    const y1 = Math.floor(lat2tile(latS, z));
    const nx = x1 - x0 + 1;
    const ny = y1 - y0 + 1;
    if (nx > 0 && ny > 0 && nx * ny <= 64) {
      const canvas = document.createElement('canvas');
      canvas.width = nx * 256;
      canvas.height = ny * 256;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#263038';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      imageryTexture = tex;
      const nw = toXZ(tile2lat(y0, z), tile2lon(x0, z));
      const se = toXZ(tile2lat(y1 + 1, z), tile2lon(x1 + 1, z));
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(se.x - nw.x, se.z - nw.z),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((nw.x + se.x) / 2, 0, (nw.z + se.z) / 2);
      world.add(plane);
      const key = terminalKey;
      for (let tx = x0; tx <= x1; tx++)
        for (let ty = y0; ty <= y1; ty++) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (key !== terminalKey || imageryTexture !== tex) return;
            ctx.drawImage(img, (tx - x0) * 256, (ty - y0) * 256);
            tex.needsUpdate = true;
          };
          img.src = USGS_TILE(z, tx, ty);
        }
    }

    // Frame the terminal.
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const size = Math.max(maxX - minX, maxZ - minZ, 300);
    controls.target.set(cx, 0, cz);
    camera.position.set(cx + size * 0.35, size * 0.95, cz + size * 0.95);
    controls.update();
  }

  /** Stable spot inside the fence for one container (approximate: the real slot is unknown). */
  const taken: THREE.Vector2[] = [];
  function slotFor(jobId: string): THREE.Vector2 {
    const rnd = seeded(hash(jobId));
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of fencePoly) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.y);
      maxZ = Math.max(maxZ, p.y);
    }
    let best = new THREE.Vector2((minX + maxX) / 2, (minZ + maxZ) / 2);
    for (let i = 0; i < 400; i++) {
      const p = new THREE.Vector2(
        minX + (maxX - minX) * (0.1 + 0.8 * rnd()),
        minZ + (maxZ - minZ) * (0.1 + 0.8 * rnd()),
      );
      // Snap to a 16 m grid so boxes line up like rows.
      p.set(Math.round(p.x / 16) * 16, Math.round(p.y / 16) * 16);
      if (!inside(p, fencePoly)) continue;
      best = p;
      if (taken.every((t) => t.distanceTo(p) > 15)) break;
    }
    taken.push(best);
    return best;
  }

  function buildItems(model: TerminalYardModel) {
    items.clear();
    pickables.length = 0;
    objects.clear();
    taken.length = 0;

    const sorted = [...model.containers].sort((a, b) => (a.jobId < b.jobId ? -1 : 1));
    for (const c of sorted) {
      const spot = slotFor(c.jobId);
      const g = new THREE.Group();
      g.position.set(spot.x, 0, spot.y);
      const box = new THREE.Mesh(geoms.box, std(c.color));
      box.position.y = CONTAINER.h / 2;
      box.rotation.y = -yardAngle + Math.PI / 2;
      const stem = new THREE.Mesh(geoms.pinStem, basic(c.color));
      stem.position.y = CONTAINER.h + 11;
      const head = new THREE.Mesh(geoms.pinHead, basic(c.color));
      head.position.y = CONTAINER.h + 24;
      g.add(box, stem, head);
      g.userData = { kind: 'container', jobId: c.jobId, label: c.containerNumber };
      items.add(g);
      pickables.push(g);
      objects.set(c.jobId, { obj: g, kind: 'container' });
    }

    let queue = 0;
    for (const t of model.trucks) {
      if (t.stage === 'departed') continue;
      const g = new THREE.Group();
      let pos: THREE.Vector3;
      let heading = 0;
      if (t.position) {
        pos = toXZ(t.position.lat, t.position.lng);
        heading = ((t.position.heading ?? 0) * Math.PI) / 180;
      } else if (t.stage === 'in_terminal') {
        const s = slotFor(`truck:${t.jobId}`);
        pos = new THREE.Vector3(s.x, 0, s.y);
        heading = -yardAngle + Math.PI / 2;
      } else {
        // Inbound without GPS: waiting outside the fence (south-west corner), in a line.
        const sw = fencePoly.reduce(
          (a, p) => (p.x - p.y < a.x - a.y ? p : a),
          fencePoly[0]!,
        );
        pos = new THREE.Vector3(sw.x - 30 - queue * 16, 0, sw.y + 30);
        queue++;
      }
      g.position.copy(pos);
      g.rotation.y = -heading;
      const chassis = new THREE.Mesh(geoms.chassis, std(0x2b2f36));
      chassis.position.y = 1;
      const cab = new THREE.Mesh(geoms.cab, std(t.color));
      cab.position.set(0, 2.5, -5);
      const head = new THREE.Mesh(geoms.pinHead, basic(t.color));
      head.scale.setScalar(0.7);
      head.position.y = 16;
      const stem = new THREE.Mesh(geoms.pinStem, basic(t.color));
      stem.scale.y = 0.6;
      stem.position.y = 9;
      g.add(chassis, cab, stem, head);
      g.userData = { kind: 'truck', jobId: t.jobId, label: t.label };
      items.add(g);
      pickables.push(g);
      objects.set(`truck:${t.jobId}`, { obj: g, kind: 'truck' });
    }

    for (const v of model.vessels) {
      const g = new THREE.Group();
      g.position.copy(toXZ(v.lat, v.lng));
      g.rotation.y = -((v.heading ?? 0) * Math.PI) / 180;
      const hull = new THREE.Mesh(geoms.hull, std(0x7c2d12));
      hull.position.y = 7;
      const bridge = new THREE.Mesh(geoms.bridge, std(0xe5e7eb));
      bridge.position.set(0, 23, 110);
      g.add(hull, bridge);
      g.userData = { kind: 'vessel', label: v.name };
      items.add(g);
    }
    applySelection();
  }

  function applySelection() {
    selectBox.visible = false;
    if (!selected) return;
    const key = selected.kind === 'truck' ? `truck:${selected.jobId}` : selected.jobId;
    const hit = objects.get(key);
    if (!hit) return;
    if (hit.kind === 'container') {
      selectBox.visible = true;
      selectBox.position.copy(hit.obj.position).setY(CONTAINER.h / 2);
      selectBox.rotation.y = -yardAngle + Math.PI / 2;
    }
  }

  function fly(obj: THREE.Object3D, dist = 260) {
    flyTo = { target: obj.position.clone(), dist };
  }

  // Picking.
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    downAt = { x: e.clientX, y: e.clientY };
    flyTo = null;
  };
  const onUp = (e: PointerEvent) => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData?.kind) o = o.parent;
    const pick: YardPick =
      o && (o.userData.kind === 'container' || o.userData.kind === 'truck')
        ? {
            kind: o.userData.kind as 'container' | 'truck',
            jobId: String(o.userData.jobId),
          }
        : null;
    selected = pick;
    applySelection();
    onPick(pick);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  // Tag over the selected item.
  const tag = document.createElement('div');
  tag.style.cssText =
    'position:absolute;left:0;top:0;pointer-events:none;padding:3px 9px;border-radius:8px;background:#FF6A1A;color:#fff;font:700 12px/1.3 Inter,system-ui,sans-serif;white-space:nowrap;transform:translate(-9999px,0);z-index:5';
  root.appendChild(tag);

  const resize = () => {
    const w = root.clientWidth || 1;
    const h = root.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();

  let raf = 0;
  const tmp = new THREE.Vector3();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (flyTo) {
      controls.target.lerp(flyTo.target, 0.08);
      const off = camera.position.clone().sub(controls.target);
      const want = off.clone().setLength(flyTo.dist);
      camera.position.copy(controls.target).add(off.lerp(want, 0.08));
      if (
        controls.target.distanceTo(flyTo.target) < 1 &&
        Math.abs(off.length() - flyTo.dist) < 2
      )
        flyTo = null;
    }
    controls.update();
    renderer.render(scene, camera);
    // Tag position.
    const key = selected
      ? selected.kind === 'truck'
        ? `truck:${selected.jobId}`
        : selected.jobId
      : '';
    const hit = key ? objects.get(key) : undefined;
    if (hit) {
      tmp.copy(hit.obj.position).setY(34).project(camera);
      if (tmp.z < 1) {
        tag.textContent = String(hit.obj.userData.label ?? '');
        tag.style.transform = `translate(${((tmp.x * 0.5 + 0.5) * root.clientWidth).toFixed(1)}px,${((-tmp.y * 0.5 + 0.5) * root.clientHeight).toFixed(1)}px) translate(-50%,-100%)`;
      } else tag.style.transform = 'translate(-9999px,0)';
    } else tag.style.transform = 'translate(-9999px,0)';
  };
  raf = requestAnimationFrame(frame);

  return {
    setModel(model) {
      const key = `${model.center.lat.toFixed(5)},${model.center.lng.toFixed(5)}:${JSON.stringify(model.fence)}`;
      if (key !== terminalKey) {
        terminalKey = key;
        buildWorld(model);
      }
      buildItems(model);
    },
    focus(jobId) {
      const hit = objects.get(jobId) ?? objects.get(`truck:${jobId}`);
      if (!hit) return false;
      selected = { kind: hit.kind, jobId };
      applySelection();
      fly(hit.obj);
      onPick(selected);
      return true;
    },
    select(pick) {
      selected = pick;
      applySelection();
      const key = pick
        ? pick.kind === 'truck'
          ? `truck:${pick.jobId}`
          : pick.jobId
        : '';
      const hit = key ? objects.get(key) : undefined;
      if (hit) fly(hit.obj);
    },
    view(kind) {
      const t = controls.target;
      const d = camera.position.distanceTo(t);
      if (kind === 'top') camera.position.set(t.x, d, t.z + 0.01);
      else camera.position.set(t.x + d * 0.3, d * 0.7, t.z + d * 0.7);
      flyTo = null;
    },
    zoom(factor) {
      const off = camera.position.clone().sub(controls.target);
      off.setLength(Math.min(6000, Math.max(120, off.length() * factor)));
      camera.position.copy(controls.target).add(off);
      flyTo = null;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const m = o.material as THREE.Material | THREE.Material[];
          (Array.isArray(m) ? m : [m]).forEach((x) => {
            (x as THREE.MeshBasicMaterial).map?.dispose();
            x.dispose();
          });
        }
      });
      imageryTexture?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      tag.remove();
    },
  };
}
