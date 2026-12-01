// @ts-nocheck
/* eslint-disable */
/**
 * APM terminal yard: 3D scene (trucks, blocks, vessels, cranes) generated from the APM yard
 * design. mountApmYard() renders it into a container element instead of the whole window:
 * DOM lookups are scoped to the container, sizes come from the container, and every listener,
 * timer, animation frame and the WebGL renderer are released by the returned cleanup.
 */
/** A real truck to place in the yard (live mode). */
export interface YardTruck {
  jobId: string;
  /** Tag over the truck, e.g. the driver or job number. */
  label: string;
  /** Short transaction, e.g. "Import pick-up". */
  job: string;
  container: string | null;
  driver: string | null;
  stage: 'inbound' | 'in_terminal' | 'departed';
  /** Carries a container (drawn on the chassis). */
  loaded: boolean;
  /** Label/value rows for the detail panel. */
  rows: Array<[string, string]>;
}

/** One of your containers to stack in the yard (live mode). */
export interface YardContainer {
  jobId: string;
  containerNumber: string;
  /** Box colour (0xRRGGBB). */
  color: number;
  /** Selection highlight / pill: 0 ok (green), 1 warning (amber), 2 problem (red). */
  st: 0 | 1 | 2;
  /** Pill text and class ('' | 'w' | 'b'). */
  pill: [string, '' | 'w' | 'b'];
  /** Subtitle under the container number. */
  sub: string;
  /** Label/value rows for the detail panel. */
  rows: Array<[string, string]>;
}

export interface ApmYardHooks {
  setLayer?: (layer: 'sat' | 'map' | 'sch') => void;
  /** Live mode only: place these trucks (departed ones are removed). */
  setRealTrucks?: (trucks: YardTruck[]) => void;
  /** Live mode only: replace the yard stacks with these containers. */
  setRealContainers?: (containers: YardContainer[]) => void;
  /** Live mode only: fly to and select your container for this job; false if it is not in the yard. */
  selectContainer?: (jobId: string) => boolean;
  /** Live mode only: select (and fly to) a real truck; null clears. */
  selectTruck?: (jobId: string | null) => void;
  [key: string]: unknown;
}

export interface ApmYardOptions {
  assetBase?: string;
  /** Show Draygo data instead of the demo simulation (no random trucks). */
  live?: boolean;
  /** A real truck was clicked in the scene (null: selection cleared). */
  onSelect?: (jobId: string | null) => void;
  /**
   * Website: an element outside the map that holds some of the scene's panels (stats, truck
   * tracker, tables). Lookups search the map container first, then this element.
   */
  panelRoot?: HTMLElement | null;
}

export interface ApmYardHandle {
  /** Hooks the scene exposes (layer switch, live trucks…). */
  yard: ApmYardHooks | null;
  /** Stops the scene and releases its listeners, timers and WebGL context. */
  destroy(): void;
}

export function mountApmYard(
  root: HTMLElement,
  __THREE: typeof import('three-r128'),
  options: ApmYardOptions = {},
): ApmYardHandle {
  const __assets = options.assetBase || '/terminal-maps/apm/';
  /** Live mode: no demo trucks; real trucks come from setRealTrucks(). */
  const __live = !!options.live;
  const __onSelect = options.onSelect || null;
  /** Live mode: instance id -> your container placed in the yard (see setRealContainers). */
  const __realCont = new Map();
  let __realContEnt = null;
  const __ctx = { yard: null, renderer: null };
  const __off = [];
  const __timers = new Set();
  const __intervals = new Set();
  const __observers = [];
  let __raf = 0;
  let __stopped = false;
  const __W = () => root.clientWidth || 1;
  const __H = () => root.clientHeight || 1;
  const __R = () => root.getBoundingClientRect();
  const __on = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    __off.push(() => target.removeEventListener(type, fn, opts));
  };
  const addEventListener = (type, fn, opts) => __on(window, type, fn, opts);
  const setTimeout = (fn, ms) => {
    const id = window.setTimeout(() => {
      __timers.delete(id);
      if (!__stopped) fn();
    }, ms);
    __timers.add(id);
    return id;
  };
  const setInterval = (fn, ms) => {
    const id = window.setInterval(() => {
      if (!__stopped) fn();
    }, ms);
    __intervals.add(id);
    return id;
  };
  const requestAnimationFrame = (fn) => {
    if (__stopped) return 0;
    __raf = window.requestAnimationFrame(fn);
    return __raf;
  };
  const __RO = window.ResizeObserver
    ? class extends window.ResizeObserver {
        constructor(cb) {
          super(cb);
          __observers.push(this);
        }
      }
    : undefined;
  const __panel = options.panelRoot || null;
  const document = {
    querySelector: (sel) =>
      root.querySelector(sel) || (__panel ? __panel.querySelector(sel) : null),
    querySelectorAll: (sel) =>
      __panel
        ? [...root.querySelectorAll(sel), ...__panel.querySelectorAll(sel)]
        : root.querySelectorAll(sel),
    createElement: (tag) => window.document.createElement(tag),
    get body() {
      return root;
    },
    get documentElement() {
      return root;
    },
    get hidden() {
      return window.document.hidden;
    },
    addEventListener: (type, fn, opts) => __on(window.document, type, fn, opts),
  };
  // Keep the scene's own size in step with the container (not only the window).
  if (window.ResizeObserver) {
    const ro = new window.ResizeObserver(() =>
      window.dispatchEvent(new Event('resize')),
    );
    ro.observe(root);
    __observers.push(ro);
  }

  (() => {
    const T = __THREE,
      S = 5,
      X = (x) => (x - 760) / S,
      Z = (y) => (y - 500) / S,
      PX = (x) => x * S + 760,
      PY = (z) => z * S + 500;
    const $ = (s) => document.querySelector(s);
    const mob =
      matchMedia('(max-width:820px)').matches ||
      /Mobi|Android/i.test(navigator.userAgent);
    function rng(seed) {
      return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const R = rng(20261124),
      ri = (a, b) => a + Math.floor(R() * (b - a + 1)),
      pick = (a) => a[Math.floor(R() * a.length)];
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
      lerp = (a, b, t) => a + (b - a) * t,
      ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    const lin = (c) => new T.Color(c).convertSRGBToLinear();
    const CL = 2.44,
      CH = 0.52,
      CW = 0.49,
      BP = 2.62,
      RP = 0.56,
      TP = 0.53,
      TB = 0.27;
    /* ---------- renderer / scene ---------- */
    const canvas = $('#c');
    let renderer;
    try {
      renderer = __ctx.renderer = new T.WebGLRenderer({
        canvas,
        antialias: !mob,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      $('#err').style.display = 'grid';
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.5 : 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = !mob;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene();
    scene.background = new T.Color(0xcfe0ea);
    scene.fog = new T.Fog(0xcfe0ea, 900, 2800);
    const cam = new T.PerspectiveCamera(32, 1, 2, 6000);
    const skyU = {
      top: { value: new T.Color(0x4f8fd4) },
      hor: { value: new T.Color(0xcfe0ea) },
      sunD: { value: new T.Vector3(0, 1, 0) },
      sunC: { value: new T.Color(1, 0.95, 0.82) },
      cloudC: { value: new T.Color(1, 1, 1) },
      star: { value: 0 },
      cov: { value: 0.6 },
      tm: { value: new T.Vector2() },
    };
    const sky = new T.Mesh(
      new T.SphereGeometry(4500, 32, 18),
      new T.ShaderMaterial({
        uniforms: skyU,
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader:
          'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform vec3 top,hor,sunD,sunC,cloudC;uniform float star,cov;uniform vec2 tm;varying vec3 vD;float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}' +
          'void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);vec3 c=mix(hor,top,pow(h,.45));float s=max(dot(d,sunD),0.);c+=sunC*(smoothstep(.9992,.9996,s)*1.3+pow(s,120.)*.3+pow(s,9.)*.12);' +
          'vec2 g=floor(d.xz/(abs(d.y)+.35)*110.);c+=vec3(step(.993,h21(g)))*star*h;vec2 q=d.xz/(max(d.y,0.)+.16)*1.5+tm;float cl=n2(q)*.5+n2(q*2.1)*.3+n2(q*4.3)*.2;cl=smoothstep(cov,cov+.22,cl)*smoothstep(.0,.16,d.y);c=mix(c,cloudC,cl*.8);gl_FragColor=vec4(c,1.);}',
      }),
    );
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    scene.add(sky);
    const hemi = new T.HemisphereLight(lin(0xdbe9ff), lin(0x8f8b84), 0.5);
    scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff0dc, 1.6);
    sun.position.set(-190, 165, 125);
    skyU.sunD.value.copy(sun.position).normalize();
    sun.castShadow = !mob;
    Object.assign(sun.shadow.camera, {
      left: -215,
      right: 215,
      top: 170,
      bottom: -170,
      near: 40,
      far: 700,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.bias = -0.0022;
    sun.shadow.normalBias = 0.16;
    scene.add(sun);
    scene.add(sun.target);

    const M = (c, o) =>
      new T.MeshStandardMaterial(
        Object.assign({ color: lin(c), roughness: 0.82, metalness: 0.02 }, o || {}),
      );
    function box(w, h, d, mat, x, y, z, par) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      (par || scene).add(m);
      return m;
    }
    function mergeBoxes(list) {
      const pos = [],
        nor = [],
        idx = [];
      let off = 0;
      list.forEach((s) => {
        const g = new T.BoxGeometry(s[0], s[1], s[2]);
        if (s[7]) g.rotateZ(s[7]);
        if (s[6]) g.rotateY(s[6]);
        g.translate(s[3], s[4], s[5]);
        const p = g.attributes.position.array,
          n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) {
          pos.push(p[i]);
          nor.push(n[i]);
        }
        const ix = g.index.array;
        for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off);
        off += g.attributes.position.count;
      });
      const o = new T.BufferGeometry();
      o.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      o.setIndex(idx);
      return o;
    }
    function mergeG(list) {
      const pos = [],
        nor = [];
      list.forEach((g0) => {
        const g = g0.index ? g0.toNonIndexed() : g0,
          p = g.attributes.position.array,
          n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) {
          pos.push(p[i]);
          nor.push(n[i]);
        }
      });
      const o = new T.BufferGeometry();
      o.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      return o;
    }
    const cyl = (r, len, x, y, z) => {
      const g = new T.CylinderGeometry(r, r, len, 10);
      g.rotateX(Math.PI / 2);
      g.translate(x, y, z);
      return g;
    };
    const bx = (w, h, d, x, y, z) => {
      const g = new T.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      return g;
    };
    const cTexC = (() => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 32; i++) {
        const x = i * 8,
          gr = g.createLinearGradient(x, 0, x + 8, 0);
        gr.addColorStop(0, '#bdbdbd');
        gr.addColorStop(0.25, '#ffffff');
        gr.addColorStop(0.6, '#efefef');
        gr.addColorStop(1, '#adadad');
        g.fillStyle = gr;
        g.fillRect(x, 4, 8, 56);
      }
      g.fillStyle = '#cfcfcf';
      g.fillRect(0, 0, 256, 4);
      g.fillRect(0, 60, 256, 4);
      g.fillRect(0, 0, 3, 64);
      g.fillRect(253, 0, 3, 64);
      const gg = g.createLinearGradient(0, 26, 0, 64);
      gg.addColorStop(0, 'rgba(60,45,30,0)');
      gg.addColorStop(1, 'rgba(60,45,30,.25)');
      g.fillStyle = gg;
      g.fillRect(0, 0, 256, 64);
      const rr = rng(5);
      for (let i = 0; i < 46; i++) {
        g.fillStyle = 'rgba(75,52,35,' + (0.05 + rr() * 0.13) + ')';
        g.fillRect(rr() * 256, rr() * 64, 1 + rr() * 5, 2 + rr() * 16);
      }
      return c;
    })();
    const cTex = new T.CanvasTexture(cTexC);
    cTex.encoding = T.sRGBEncoding;
    cTex.anisotropy = 4;
    const cBump = new T.CanvasTexture(cTexC);
    const CM = () =>
      new T.MeshStandardMaterial({
        color: 0xffffff,
        map: cTex,
        bumpMap: cBump,
        bumpScale: 0.005,
        roughness: 0.58,
        metalness: 0.12,
      });
    function contBox(longZ) {
      const g = new T.BoxGeometry(longZ ? CW : CL, CH, longZ ? CL : CW),
        uv = g.attributes.uv,
        e = longZ ? 16 : 0;
      for (let i = e; i < e + 8; i++) uv.setX(i, uv.getX(i) * 0.19);
      if (longZ)
        for (let i = 8; i < 16; i++) {
          const u = uv.getX(i);
          uv.setX(i, uv.getY(i));
          uv.setY(i, u);
        }
      return g;
    }
    const nightMats = []; // materials whose glow follows the night factor
    const glowM = (c) => {
      const m = new T.MeshStandardMaterial({
        color: lin(0x2a3138),
        emissive: lin(c),
        emissiveIntensity: 0,
        roughness: 0.5,
      });
      nightMats.push(m);
      return m;
    };
    const winMat = glowM(0xffd9a0),
      lampMat = glowM(0xfff2cf),
      headMat = glowM(0xffffff),
      tailMat = glowM(0xff3020);

    /* ---------- yard model ---------- */

    const blocks = [],
      byName = {};
    function mkBlock(name, a0, a1, cc, o) {
      const b = Object.assign(
        { name, rows: 6, lane: false, type: 'dry', maxT: 4, vert: false, zone: null },
        o || {},
      );
      if (b.vert) {
        b.a0 = Z(a0);
        b.a1 = Z(a1);
        b.cc = X(cc);
      } else {
        b.a0 = X(a0);
        b.a1 = X(a1);
        b.cc = Z(cc);
      }
      b.bays = Math.floor((b.a1 - b.a0) / BP);
      b.pad = (b.a1 - b.a0 - b.bays * BP) / 2;
      if (b.lane) {
        b.rows = 6;
        b.c0 = b.cc - 2;
        b.laneC = b.cc + 1.5;
        b.cMin = b.cc - 2.6;
        b.cMax = b.cc + 2.4;
      } else {
        b.c0 = b.cc - ((b.rows - 1) * RP) / 2;
        b.cMin = b.c0 - 0.42;
        b.cMax = b.c0 + (b.rows - 1) * RP + 0.42;
      }
      b.stk = [];
      b.queue = [];
      b.moves = ri(40, 180);
      b.idx = blocks.length;
      blocks.push(b);
      byName[name] = b;
      return b;
    }
    const bayA = (b, i) => b.a0 + b.pad + BP / 2 + i * BP;
    for (let i = 0; i < 9; i++) {
      const y = 905 - i * 31.5;
      mkBlock('G20' + (i + 1), 495, 745, y, { lane: true, zone: 'L2' });
      mkBlock('G30' + (i + 1), 772, 968, y, { lane: true, zone: 'L3' });
      if (i < 7) mkBlock('G40' + (i + 1), 992, 1195, y, { lane: true, zone: 'L4' });
    }
    [893, 862, 831].forEach((y, i) => mkBlock('G50' + (i + 1), 1224, 1420, y));
    [
      [592, 'G310'],
      [562, 'G312'],
      [532, 'G315'],
    ].forEach((a) => mkBlock(a[1], 772, 968, a[0], { rows: 5 }));
    for (let i = 0; i < 7; i++) {
      const y = 355 - i * 28.4,
        nm = (c) => (i < 3 ? 'G' + c + [24, 25, 27][i] : 'MMR' + c + (i - 2));
      mkBlock(nm(2), 470, 735, y);
      mkBlock(nm(3), 772, 965, y, { lane: true, zone: 'U3' });
      mkBlock(nm(4), 992, 1195, y, { lane: true, zone: 'U4' });
    }
    [448, 418, 388].forEach((y, i) => {
      mkBlock('RF-A' + (i + 1), 840, 965, y, {
        lane: true,
        zone: 'U3',
        type: 'reefer',
        maxT: 3,
      });
      mkBlock('RF-B' + (i + 1), 995, 1195, y, {
        lane: true,
        zone: 'U4',
        type: 'reefer',
        maxT: 3,
      });
    });
    [548, 583].forEach((y, i) =>
      mkBlock('RF-C' + (i + 1), 995, 1195, y, { type: 'reefer', maxT: 3, blue: true }),
    );
    [395, 425, 455].forEach((y, i) =>
      mkBlock('MT' + (i + 1), 585, 735, y, {
        type: 'empty',
        maxT: 5,
        zone: i === 1 ? 'MT' : null,
      }),
    );
    [
      [190, 385, 'G6'],
      [410, 600, 'G7'],
      [620, 805, 'G8'],
    ].forEach((gp) =>
      [1238, 1268, 1298, 1328, 1358, 1388, 1418].forEach((x, ci) =>
        mkBlock(gp[2] + '0' + (ci < 6 ? 7 - ci : 0), gp[0], gp[1], x, { vert: true }),
      ),
    );
    [1298, 1328, 1358, 1388, 1418].forEach((x, ci) =>
      mkBlock('G90' + (ci < 4 ? 5 - ci : 0), 30, 170, x, { vert: true }),
    );

    const PAL = [
      0x8a3b2c, 0x8a3b2c, 0x93402e, 0xa04a2f, 0x1c3f7c, 0x2a5a9a, 0x2e7d4f, 0xd4a93c,
      0x7f8790, 0x8fa7b5, 0x8fa7b5, 0xe2661a, 0xc8325f, 0x3f7f96, 0xb9b4a6, 0x7a2f2a,
    ];
    const jit = (id) => 0.72 + ((((id * 2654435761) >>> 0) % 1000) / 1000) * 0.36;
    const colFor = (b) =>
      b.type === 'reefer'
        ? b.blue
          ? pick([0x2f7fd0, 0x2f7fd0, 0x4b93d8, 0xf2f3f0])
          : pick([0xf2f3f0, 0xf2f3f0, 0xe4eaee, 0xf6f1e2])
        : pick(PAL);
    let total = 0,
      cap = 0,
      stV = false;
    const SCH = [0x22c55e, 0xf59e0b, 0xef4444],
      SCL = SCH.map((c) => lin(c));
    const stO = {},
      bolO = {};
    const stOf = (id) => {
        if (stO[id] != null) return stO[id];
        const b = blocks[cB[id]];
        if (!b || b.type === 'empty') return 0;
        const v = rng(id * 977 + 3)();
        return v < 0.07 ? 2 : v < 0.19 ? 1 : 0;
      },
      stHex = (id) => (blocks[cB[id]].type === 'empty' ? 0x8a9099 : SCH[stOf(id)]);
    blocks.forEach((b) => {
      for (let i = 0; i < b.bays; i++) {
        const row = [];
        for (let r = 0; r < b.rows; r++) {
          let h = R() < 0.1 ? 0 : ri(1, b.maxT);
          if (R() < 0.32) h = Math.max(1, h - 1);
          row.push(h);
          total += h;
          cap += b.maxT;
        }
        b.stk.push(row);
      }
    });
    const NI = total + 400,
      yard = new T.InstancedMesh(contBox(), CM(), NI);
    yard.castShadow = yard.receiveShadow = true;
    yard.frustumCulled = false;
    scene.add(yard);
    const cB = new Int16Array(NI),
      cBay = new Int16Array(NI),
      cRow = new Int8Array(NI),
      cTier = new Int8Array(NI),
      cCol = new Int32Array(NI),
      free = [];
    const dum = new T.Object3D(),
      tc = new T.Color(),
      ZERO = new T.Matrix4().makeScale(0, 0, 0);
    function slotPos(b, bay, row, tier, o) {
      const a = bayA(b, bay),
        c = b.c0 + row * RP,
        y = CH / 2 + tier * TP + 0.02;
      return b.vert ? o.set(c, y, a) : o.set(a, y, c);
    }
    function placeInst(id, b, bay, row, tier, col) {
      slotPos(b, bay, row, tier, dum.position);
      dum.rotation.set(0, b.vert ? Math.PI / 2 : 0, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      yard.setMatrixAt(id, dum.matrix);
      cB[id] = b.idx;
      yard.setColorAt(
        id,
        tc
          .setHex(stV ? stHex(id) : col)
          .convertSRGBToLinear()
          .multiplyScalar(jit(id)),
      );
      cBay[id] = bay;
      cRow[id] = row;
      cTier[id] = tier;
      cCol[id] = col;
      yard.instanceMatrix.needsUpdate = true;
      if (yard.instanceColor) yard.instanceColor.needsUpdate = true;
    }
    function hideInst(id) {
      delete stO[id];
      delete bolO[id];
      cNum[id] = cno(id * 31 + 11);
      yard.setMatrixAt(id, ZERO);
      cB[id] = -1;
      free.push(id);
      yard.instanceMatrix.needsUpdate = true;
    }
    {
      let id = 0;
      blocks.forEach((b) => {
        b.stk = b.stk.map((row, bay) =>
          row.map((h, r) => {
            const a = [];
            for (let t = 0; t < h; t++) {
              placeInst(id, b, bay, r, t, colFor(b));
              a.push(id++);
            }
            return a;
          }),
        );
      });
      for (; id < NI; id++) {
        yard.setMatrixAt(id, ZERO);
        cB[id] = -1;
        free.push(id);
      }
    }
    let used = total;

    /* ---------- ground texture ---------- */
    const AW = 478,
      A1 = 757,
      A2 = 980,
      A3 = 1205,
      YM = 612,
      YB = 932,
      YT = 160,
      YO = 505;
    const IN = [
        [8, -430],
        [8, 790],
        [46, 815],
        [120, 815],
        [255, 806],
        [338, 690],
        [415, 634],
        [478, 612],
      ],
      OUT = [
        [560, 505],
        [350, 512],
        [235, 512],
        [72, 512],
        [30, 492],
        [30, -430],
      ];
    const UTRP = [
      [1448, 500],
      [1448, 916],
      [1214, 916],
      [1214, 180],
      [1448, 180],
      [1448, 500],
    ];
    const GX0 = -100,
      GY0 = -60,
      GX1 = 1505,
      GY1 = 975,
      K = mob ? 1.25 : 2;
    const gc = document.createElement('canvas');
    gc.width = (GX1 - GX0) * K;
    gc.height = (GY1 - GY0) * K;
    (function drawGround() {
      const g = gc.getContext('2d');
      g.setTransform(K, 0, 0, K, -GX0 * K, -GY0 * K);
      const line = (pts, w, col, dash) => {
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.lineWidth = w;
        g.strokeStyle = col;
        g.lineJoin = g.lineCap = 'round';
        g.setLineDash(dash || []);
        g.stroke();
        g.setLineDash([]);
      };
      const fillP = (pts, col) => {
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.fillStyle = col;
        g.fill();
      };
      const txt = (s, x, y, sz, col, rot, al) => {
        g.save();
        g.translate(x, y);
        if (rot) g.rotate(rot);
        g.font = '700 ' + sz + 'px system-ui,Arial,sans-serif';
        g.fillStyle = col;
        g.textAlign = al || 'left';
        g.fillText(s, 0, 0);
        g.restore();
      };
      const chev = (x, y, a, col) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.strokeStyle = col;
        g.lineWidth = 1.8;
        g.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          g.beginPath();
          g.moveTo(-3 + i * 4, -3);
          g.lineTo(i * 4, 0);
          g.lineTo(-3 + i * 4, 3);
          g.stroke();
        }
        g.restore();
      };
      const chevAlong = (pts, col, step) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i],
            b = pts[i + 1],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            L = Math.hypot(dx, dy),
            n = Math.floor(L / step);
          for (let k = 1; k <= n; k++) {
            const t = (k - 0.5) / n;
            chev(a[0] + dx * t, a[1] + dy * t, Math.atan2(dy, dx), col);
          }
        }
      };
      g.fillStyle = '#7f8389';
      g.fillRect(GX0, GY0, GX1 - GX0, GY1 - GY0);
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)';
        g.fillRect(
          GX0 + R() * (GX1 - GX0),
          GY0 + R() * (GY1 - GY0),
          8 + R() * 60,
          4 + R() * 30,
        );
      }
      fillP(
        [
          [GX0, GY0],
          [0, GY0],
          [0, GY1],
          [GX0, GY1],
        ],
        '#727a5c',
      );
      fillP(
        [
          [45, 880],
          [380, 890],
          [600, 975],
          [45, 975],
        ],
        '#727a5c',
      );
      fillP(
        [
          [45, GY0],
          [420, GY0],
          [420, -5],
          [100, 70],
          [45, 160],
        ],
        '#727a5c',
      );
      g.fillStyle = '#50545c';
      g.fillRect(-4, GY0, 48, GY1 - GY0);

      // quay aprons
      g.fillStyle = '#a3a7ad';
      g.fillRect(1440, 170, 65, 805);
      g.fillRect(1130, 922, 375, 53);
      line(
        [
          [1470, 170],
          [1470, 975],
        ],
        1,
        '#5a5f66',
      );
      line(
        [
          [1500, 170],
          [1500, 975],
        ],
        1,
        '#5a5f66',
      );
      line(
        [
          [1130, 940],
          [1505, 940],
        ],
        1,
        '#5a5f66',
      );
      line(
        [
          [1130, 970],
          [1505, 970],
        ],
        1,
        '#5a5f66',
      );
      line(
        [
          [1503, 170],
          [1503, 973],
          [1130, 973],
        ],
        2.5,
        '#f1c232',
        [5, 4],
      );
      txt('EAST BERTH', 1456, 585, 9, 'rgba(40,44,50,.75)', -Math.PI / 2);
      txt('SOUTH BERTH', 1250, 934, 8, 'rgba(40,44,50,.75)');
      // block pads
      blocks.forEach((b) => {
        const x0 = b.vert ? PX(b.cMin) : PX(b.a0),
          x1 = b.vert ? PX(b.cMax) : PX(b.a1),
          y0 = b.vert ? PY(b.a0) : PY(b.cMin),
          y1 = b.vert ? PY(b.a1) : PY(b.cMax);
        g.fillStyle =
          b.type === 'reefer' ? '#b3bcc4' : b.type === 'empty' ? '#a39d94' : '#9ca1a8';
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.strokeStyle = 'rgba(255,255,255,.4)';
        g.lineWidth = 0.6;
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        if (b.lane) {
          const ly = PY(b.laneC);
          g.fillStyle = '#737880';
          g.fillRect(x0, ly - 3.4, x1 - x0, 6.8);
          line(
            [
              [x0, ly - 3.4],
              [x1, ly - 3.4],
            ],
            0.5,
            'rgba(255,255,255,.6)',
            [4, 3],
          );
          for (let x = x0 + 40; x < x1 - 20; x += 70)
            txt(b.name, x, ly + 2.2, 5.4, '#ffd640');
        } else if (b.vert)
          txt(b.name, (x0 + x1) / 2, y0 - 3, 5.6, '#ffd640', 0, 'center');
        else txt(b.name, x0 - 3, (y0 + y1) / 2 + 2, 5.6, '#ffd640', 0, 'right');
      });
      // roads
      const rd = (p, w) => line(p, w, '#5f646c');
      rd(IN, 14);
      rd(
        [
          [AW, YM],
          [A3, YM],
        ],
        10,
      );
      rd(
        [
          [AW, YM],
          [AW, 915],
        ],
        9,
      );
      [A1, A2, A3].forEach((x) =>
        rd(
          [
            [x, YT],
            [x, YB],
          ],
          10,
        ),
      );
      rd(
        [
          [A1, YB],
          [A3, YB],
        ],
        10,
      );
      rd(
        [
          [A1, YT],
          [A3, YT],
        ],
        10,
      );
      rd([[A2, YO]].concat(OUT), 14);
      rd(UTRP, 7);
      line(UTRP, 0.5, 'rgba(241,194,50,.8)', [5, 5]);
      line(
        [
          [-2, GY0],
          [-2, GY1],
        ],
        0.8,
        '#e8e8e8',
      );
      line(
        [
          [42, GY0],
          [42, 460],
        ],
        0.8,
        '#e8e8e8',
      );
      line(
        [
          [18.3, GY0],
          [18.3, 770],
        ],
        0.6,
        '#e3b62e',
      );
      line(
        [
          [19.9, GY0],
          [19.9, 770],
        ],
        0.6,
        '#e3b62e',
      );
      txt('McLESTER ST', -9, 640, 10, 'rgba(255,255,255,.85)', -Math.PI / 2);
      // gate plazas
      g.fillStyle = '#6a6f77';
      g.fillRect(60, 792, 200, 44);
      g.fillRect(60, 478, 280, 66);
      for (let i = -3; i <= 3; i++)
        line(
          [
            [62, 815 + i * 6.2],
            [258, 815 + i * 6.2],
          ],
          0.6,
          'rgba(255,255,255,.7)',
        );
      for (let i = -5; i <= 5; i++)
        line(
          [
            [62, 512 + i * 6],
            [338, 512 + i * 6],
          ],
          0.6,
          'rgba(255,255,255,.7)',
        );
      for (let i = 0; i < 12; i++)
        txt(String(12 - i), 332, 512 + (i - 5.5) * 6 + 2, 4.2, '#ffd640', 0, 'right');
      chevAlong(IN.slice(1), '#39d353', 26);
      chevAlong([[A2, YO]].concat(OUT), '#ff4b3a', 30);
      [
        [
          [AW, YM],
          [A3, YM],
        ],
        [
          [A1, YT],
          [A1, YB],
        ],
        [
          [A2, YB],
          [A2, YT],
        ],
        [
          [A3, YM],
          [A3, YB],
        ],
        [
          [A3, YM],
          [A3, YT],
        ],
        [
          [A1, YB],
          [A2, YB],
        ],
        [
          [A3, YB],
          [A2, YB],
        ],
        [
          [A3, YT],
          [A1, YT],
        ],
        [
          [AW, YM],
          [AW, 915],
        ],
      ].forEach((p) => chevAlong(p, 'rgba(255,255,255,.75)', 62));
      // parking / stripes
      const stripes = (x0, y0, x1, y1, st) => {
        for (let x = x0; x <= x1; x += st)
          line(
            [
              [x, y0],
              [x, y1],
            ],
            0.5,
            'rgba(255,255,255,.65)',
          );
      };
      g.fillStyle = '#777c84';
      g.fillRect(490, 528, 250, 70);
      stripes(495, 532, 735, 560, 8);
      stripes(495, 568, 735, 595, 8);
      txt("DRIVER'S ASSISTANCE PARKING", 500, 566.5, 5.5, '#ffd640');
      g.fillStyle = '#7b8088';
      g.fillRect(68, 348, 265, 94);
      stripes(74, 352, 326, 392, 6.5);
      stripes(74, 400, 326, 438, 6.5);
      txt('CHASSIS YARD', 76, 398, 5.5, '#ffd640');
      stripes(72, 322, 400, 344, 5);
      stripes(280, 262, 400, 298, 5);
      g.fillStyle = '#8f949b';
      g.fillRect(995, 618, 202, 90);
      g.setLineDash([4, 3]);
      g.strokeStyle = '#f1c232';
      g.lineWidth = 1;
      g.strokeRect(995, 618, 202, 90);
      g.setLineDash([]);
      txt('REEFER GARAGE · M&R', 1040, 632, 6, '#ffd640');
      stripes(1050, 650, 1190, 690, 7);
      g.fillStyle = '#7d8289';
      g.fillRect(470, 25, 790, 112);
      stripes(478, 32, 1252, 78, 9);
      stripes(478, 88, 1252, 130, 9);
      txt('WHEELED / CHASSIS PARKING', 480, 84.5, 6, '#ffd640');
      txt('UNLOCK PINS HERE', 262, 742, 6, '#ffd640', -0.94);
      txt('LOCK PINS · CUSTOMS', 70, 474, 6, '#ffd640');
      txt('GATE IN', 70, 790, 7, '#39d353');
      txt('GATE OUT', 262, 474, 7, '#ff6b5c');
      // wear and tear: tyre tracks, stains, cracks, slab joints, grain
      const trk = (pts, a) =>
        [-1, 1].forEach((o) => {
          g.save();
          g.translate(o * 0.9, o * 0.9);
          line(pts, 0.8, 'rgba(22,22,26,' + a + ')');
          g.restore();
        });
      [
        IN,
        [[A2, YO]].concat(OUT),
        [
          [AW, YM],
          [A3, YM],
        ],
        [
          [A1, YT],
          [A1, YB],
        ],
        [
          [A2, YT],
          [A2, YB],
        ],
        [
          [A3, YT],
          [A3, YB],
        ],
        [
          [A1, YB],
          [A3, YB],
        ],
        [
          [A1, YT],
          [A3, YT],
        ],
        UTRP,
      ].forEach((p) => trk(p, 0.16));
      blocks.forEach((b) => {
        if (b.lane) {
          const ly = PY(b.laneC);
          trk(
            [
              [PX(b.a0) - 12, ly],
              [PX(b.a1) + 12, ly],
            ],
            0.13,
          );
        }
      });
      for (let i = 0; i < 650; i++) {
        const x = 50 + R() * 1450,
          y = R() * 975,
          r0 = 1.5 + R() * 8,
          gr = g.createRadialGradient(x, y, 0, x, y, r0);
        gr.addColorStop(0, 'rgba(18,18,20,' + (0.06 + R() * 0.14) + ')');
        gr.addColorStop(1, 'rgba(18,18,20,0)');
        g.fillStyle = gr;
        g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2);
      }
      for (let i = 0; i < 170; i++) {
        let x = 50 + R() * 1450,
          y = R() * 975;
        const pts = [[x, y]];
        for (let k = 0; k < 5 + R() * 7; k++) {
          x += (R() - 0.5) * 16;
          y += (R() - 0.5) * 16;
          pts.push([x, y]);
        }
        line(pts, 0.35, 'rgba(28,28,32,.38)');
      }
      for (let x = 1440; x < 1505; x += 13)
        line(
          [
            [x, 170],
            [x, 975],
          ],
          0.35,
          'rgba(60,62,66,.4)',
        );
      for (let y = 170; y < 975; y += 13)
        line(
          [
            [1440, y],
            [1505, y],
          ],
          0.35,
          'rgba(60,62,66,.4)',
        );
      for (let x = 1130; x < 1440; x += 13)
        line(
          [
            [x, 922],
            [x, 975],
          ],
          0.35,
          'rgba(60,62,66,.4)',
        );
      const bdg = (t, x, y) => {
        g.fillStyle = '#f1c232';
        g.fillRect(x - 9, y - 4.5, 18, 9);
        g.strokeStyle = '#1b1b1b';
        g.lineWidth = 0.7;
        g.strokeRect(x - 9, y - 4.5, 18, 9);
        txt(t, x, y + 2.6, 7, '#1b1b1b', 0, 'center');
      };
      [
        ['R1', 395, 648],
        ['R2', 620, 612],
        ['R2', 870, 612],
        ['R2', 1095, 612],
        ['R3', 478, 760],
        ['R4', 757, 740],
        ['R4', 757, 300],
        ['R5', 980, 740],
        ['R5', 980, 300],
        ['R6', 1205, 740],
        ['R6', 1205, 300],
        ['R7', 870, 932],
        ['R7', 1095, 932],
        ['R8', 870, 160],
        ['R8', 1095, 160],
        ['R9', 770, 505],
        ['R9', 455, 508],
        ['Q1', 1448, 640],
      ].forEach((a) => bdg(a[0], a[1], a[2]));
      g.save();
      g.translate(-62, -30);
      g.rotate(-0.4852);
      txt('N', 0, 12, 16, 'rgba(255,255,255,.85)', 0, 'center');
      fillP(
        [
          [0, -22],
          [6, -6],
          [-6, -6],
        ],
        'rgba(255,255,255,.85)',
      );
      g.restore();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const im = g.getImageData(0, 0, gc.width, gc.height),
        d = im.data;
      let sd = 12345;
      for (let i = 0; i < d.length; i += 4) {
        sd = (sd * 1664525 + 1013904223) | 0;
        const n = ((sd >>> 24) - 128) * 0.085;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
      g.putImageData(im, 0, 0);
    })();
    const gtex = new T.CanvasTexture(gc);
    gtex.encoding = T.sRGBEncoding;
    gtex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const gw = (GX1 - GX0) / S,
      gh = (GY1 - GY0) / S,
      gcx = X((GX0 + GX1) / 2),
      gcz = Z((GY0 + GY1) / 2);
    const groundMat = new T.MeshStandardMaterial({
      map: gtex,
      roughness: 0.95,
      metalness: 0,
    });
    const ground = new T.Mesh(new T.PlaneGeometry(gw, gh), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(gcx, 0, gcz);
    ground.receiveShadow = true;
    scene.add(ground);
    box(gw, 3, gh, M(0x6f747b), gcx, -1.52, gcz).castShadow = false;
    const snowMat = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const snowP = new T.Mesh(new T.PlaneGeometry(gw, gh), snowMat);
    snowP.rotation.x = -Math.PI / 2;
    snowP.position.set(gcx, 0.03, gcz);
    scene.add(snowP);
    const WS = mob ? [44, 36] : [120, 96];
    const water = new T.Mesh(
      new T.PlaneGeometry(3600, 3000, WS[0], WS[1]),
      new T.MeshPhongMaterial({
        color: lin(0x2b4047),
        specular: lin(0x8ea1aa),
        shininess: 80,
        flatShading: true,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(-100, -1.25, 60);
    scene.add(water);
    /* surroundings: generic industrial context around the terminal (not surveyed) */
    const OX0 = -1700,
      OY0 = -1300,
      OX1 = 1505,
      OY2 = 2300,
      OK2 = mob ? 0.3 : 0.5,
      oc = document.createElement('canvas');
    oc.width = (OX1 - OX0) * OK2;
    oc.height = (OY2 - OY0) * OK2;
    const ctxB = [],
      ctxT = [];
    (function () {
      const g = oc.getContext('2d');
      g.setTransform(OK2, 0, 0, OK2, -OX0 * OK2, -OY0 * OK2);
      const r = rng(77),
        W = OX1 - OX0,
        H = OY2 - OY0;
      g.fillStyle = '#585b60';
      g.fillRect(OX0, OY0, W, H);
      const lot = (x0, y0, x1, y1) => {
        const k = r(),
          w = x1 - x0,
          h = y1 - y0;
        if (k < 0.42) {
          g.fillStyle = '#6f7275';
          g.fillRect(x0, y0, w, h);
          const m = 14 + r() * 18,
            b0 = x0 + m,
            c0 = y0 + m,
            b1 = x1 - m - r() * 40,
            c1 = y1 - m - 18 - r() * 30;
          if (b1 - b0 > 40 && c1 - c0 > 40) {
            ctxB.push([
              b0,
              c0,
              b1,
              c1,
              2 + r() * 2.2,
              [0xd8d6cf, 0xbfc3c6, 0xa8adb0, 0xcfc6b4, 0x8e9499, 0x9aa7b3][
                Math.floor(r() * 6)
              ],
            ]);
            g.fillStyle = 'rgba(0,0,0,.28)';
            g.fillRect(b0 + 5, c0 + 5, b1 - b0, c1 - c0);
          }
          g.strokeStyle = 'rgba(255,255,255,.5)';
          g.lineWidth = 0.8;
          for (let x = x0 + 6; x < x1 - 6; x += 6) {
            g.beginPath();
            g.moveTo(x, y1 - 12);
            g.lineTo(x, y1 - 3);
            g.stroke();
            if (r() < 0.4) {
              g.fillStyle = r() < 0.5 ? '#d9dbdd' : '#3c4046';
              g.fillRect(x + 1, y1 - 11, 4, 8);
            }
          }
        } else if (k < 0.62) {
          g.fillStyle = '#817e77';
          g.fillRect(x0, y0, w, h);
          const cs = [
            '#8a3b2c',
            '#1c3f7c',
            '#2e7d4f',
            '#d4a93c',
            '#8fa7b5',
            '#e2661a',
            '#7f8790',
          ];
          for (let y = y0 + 8; y < y1 - 10; y += 9)
            for (let x = x0 + 8; x < x1 - 30; x += 27)
              if (r() < 0.7) {
                g.fillStyle = cs[Math.floor(r() * 7)];
                g.fillRect(x, y, 24, 5.5);
              }
        } else if (k < 0.72) {
          g.fillStyle = '#8a8983';
          g.fillRect(x0, y0, w, h);
          for (let y = y0 + 45; y < y1 - 35; y += 75)
            for (let x = x0 + 45; x < x1 - 35; x += 75) {
              const q = 16 + r() * 14;
              ctxT.push([x, y, q, 2.5 + r() * 2.5]);
              g.fillStyle = 'rgba(0,0,0,.25)';
              g.beginPath();
              g.arc(x + 6, y + 6, q, 0, 7);
              g.fill();
            }
        } else if (k < 0.86) {
          g.fillStyle = '#696b6e';
          g.fillRect(x0, y0, w, h);
          g.strokeStyle = 'rgba(255,255,255,.45)';
          g.lineWidth = 0.8;
          for (let y = y0 + 10; y < y1 - 20; y += 34)
            for (let x = x0 + 6; x < x1 - 6; x += 7) {
              g.beginPath();
              g.moveTo(x, y);
              g.lineTo(x, y + 14);
              g.stroke();
              if (r() < 0.35) {
                g.fillStyle = r() < 0.5 ? '#d9dbdd' : '#3c4046';
                g.fillRect(x + 1, y + 1, 5, 12);
              }
            }
        } else {
          g.fillStyle = '#6c7156';
          g.fillRect(x0, y0, w, h);
          for (let i = 0; i < 40; i++) {
            g.fillStyle = 'rgba(72,80,52,.5)';
            g.beginPath();
            g.arc(
              x0 + 10 + r() * (w - 20),
              y0 + 10 + r() * (h - 20),
              5 + r() * 12,
              0,
              7,
            );
            g.fill();
          }
        }
      };
      const CX = [
          -1690, -1430, -1170, -920, -770, -610, -360, -110, 150, 420, 700, 980, 1250,
          1500,
        ],
        RY = [
          -1290, -1060, -820, -590, -360, -120, 120, 360, 600, 840, 975, 1230, 1480,
          1740, 2000, 2290,
        ];
      for (let i = 0; i < CX.length - 1; i++)
        for (let j = 0; j < RY.length - 1; j++) {
          const x0 = CX[i],
            x1 = CX[i + 1],
            y0 = RY[j],
            y1 = RY[j + 1];
          if (x0 === -770) continue;
          if (y1 <= -360 || (x1 <= -110 && y1 <= 975) || x1 <= -360)
            lot(x0 + 5, y0 + 5, x1 - 5, y1 - 5);
        }
      g.fillStyle = '#6c7156';
      g.fillRect(-770, OY0, 160, H);
      g.fillStyle = '#484b50';
      g.fillRect(-710, OY0, 40, H);
      g.fillStyle = '#777a70';
      g.fillRect(-694, OY0, 8, H);
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 0.5;
      g.setLineDash([6, 8]);
      [-704, -700, -680, -676].forEach((x) => {
        g.beginPath();
        g.moveTo(x, OY0);
        g.lineTo(x, OY2);
        g.stroke();
      });
      g.setLineDash([]);
      g.fillStyle = '#69655e';
      g.fillRect(-105, -355, 1610, 290);
      const cs = [
        '#8a3b2c',
        '#1c3f7c',
        '#2e7d4f',
        '#d4a93c',
        '#8fa7b5',
        '#e2661a',
        '#3a3d42',
        '#3a3d42',
      ];
      for (let y = -340; y < -80; y += 10) {
        g.fillStyle = '#3d3f43';
        g.fillRect(-100, y, 1600, 1.4);
        g.fillRect(-100, y + 3, 1600, 1.4);
        if (r() < 0.75) {
          let x = -90 + r() * 300;
          const x1 = 600 + r() * 880;
          for (; x < x1; x += 28)
            if (r() < 0.9) {
              g.fillStyle = cs[Math.floor(r() * 8)];
              g.fillRect(x, y - 0.8, 25, 6);
            }
        }
      }
      g.fillStyle = '#50545c';
      g.fillRect(-4, OY0, 48, 1300);
      for (let i = 0; i < 3200; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
        g.fillRect(OX0 + r() * W, OY0 + r() * H, 8 + r() * 70, 5 + r() * 40);
      }
    })();
    const otex = new T.CanvasTexture(oc);
    otex.encoding = T.sRGBEncoding;
    otex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const _sc0 = scene.children.length;
    {
      const pos = [],
        uv = [],
        nor = [],
        quad = (x0, y0, x1, y1) => {
          [
            [x0, y0],
            [x0, y1],
            [x1, y1],
            [x0, y0],
            [x1, y1],
            [x1, y0],
          ].forEach((q) => {
            pos.push(X(q[0]), -0.06, Z(q[1]));
            nor.push(0, 1, 0);
            uv.push((q[0] - OX0) / (OX1 - OX0), 1 - (q[1] - OY0) / (OY2 - OY0));
          });
        };
      quad(OX0, OY0, OX1, 975);
      quad(OX0, 975, -350, OY2);
      const og = new T.BufferGeometry();
      og.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      og.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      og.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const om = new T.Mesh(
        og,
        new T.MeshStandardMaterial({ map: otex, roughness: 0.96 }),
      );
      om.frustumCulled = false;
      scene.add(om);
      const sk = M(0x55585c);
      box(
        (OX1 - OX0) / S,
        1.4,
        (975 - OY0) / S,
        sk,
        X((OX0 + OX1) / 2),
        -0.78,
        Z((OY0 + 975) / 2),
      ).castShadow = false;
      box(
        (-350 - OX0) / S,
        1.4,
        (OY2 - 975) / S,
        sk,
        X((OX0 - 350) / 2),
        -0.78,
        Z((975 + OY2) / 2),
      ).castShadow = false;
      const bm = new T.InstancedMesh(
        new T.BoxGeometry(1, 1, 1),
        M(0xffffff, { roughness: 0.9 }),
        ctxB.length,
      );
      ctxB.forEach((b, i) => {
        dum.position.set(X((b[0] + b[2]) / 2), b[4] / 2, Z((b[1] + b[3]) / 2));
        dum.rotation.set(0, 0, 0);
        dum.scale.set((b[2] - b[0]) / S, b[4], (b[3] - b[1]) / S);
        dum.updateMatrix();
        bm.setMatrixAt(i, dum.matrix);
        bm.setColorAt(i, tc.setHex(b[5]).convertSRGBToLinear());
      });
      bm.frustumCulled = false;
      scene.add(bm);
      const tm = new T.InstancedMesh(
        new T.CylinderGeometry(1, 1, 1, 18),
        M(0xe4e2da, { roughness: 0.6 }),
        Math.max(1, ctxT.length),
      );
      ctxT.forEach((b, i) => {
        dum.position.set(X(b[0]), b[3] / 2, Z(b[1]));
        dum.scale.set(b[2] / S, b[3], b[2] / S);
        dum.updateMatrix();
        tm.setMatrixAt(i, dum.matrix);
      });
      tm.frustumCulled = false;
      scene.add(tm);
      dum.scale.set(1, 1, 1);
    }
    const HN = mob ? 26 : 64,
      hwM = new T.InstancedMesh(
        new T.BoxGeometry(0.38, 0.3, 0.9),
        M(0xffffff, { roughness: 0.5 }),
        HN,
      ),
      hw = [];
    hwM.frustumCulled = false;
    scene.add(hwM);
    const schem = scene.children.slice(_sc0);
    for (let i = 0; i < HN; i++) {
      const ln = i % 6,
        big = R() < 0.28;
      hw.push({
        x: X([-706, -702, -698, -682, -678, -674][ln]),
        z: Z(OY0) + R() * (Z(OY2) - Z(OY0)),
        v: (ln < 3 ? 1 : -1) * (13 + R() * 7) * (big ? 0.8 : 1),
        big,
      });
      hwM.setColorAt(
        i,
        tc
          .setHex(
            big
              ? 0xe9eaec
              : pick([
                  0xe5e7eb, 0x334155, 0xb91c1c, 0x1d4ed8, 0x9ca3af, 0x111827, 0xd1d5db,
                ]),
          )
          .convertSRGBToLinear(),
      );
    }
    function updHw(dt) {
      const z0 = Z(OY0),
        z1 = Z(OY2);
      hw.forEach((c, i) => {
        c.z += c.v * dt;
        if (c.z > z1) c.z = z0;
        if (c.z < z0) c.z = z1;
        dum.position.set(c.x, c.big ? 0.38 : 0.17, c.z);
        dum.rotation.set(0, 0, 0);
        dum.scale.set(c.big ? 1.25 : 1, c.big ? 2.2 : 1, c.big ? 3.3 : 1);
        dum.updateMatrix();
        hwM.setMatrixAt(i, dum.matrix);
      });
      dum.scale.set(1, 1, 1);
      hwM.instanceMatrix.needsUpdate = true;
    }

    /* ---------- real-world layers (USGS public-domain imagery, georeferenced to the model) ---------- */
    // Model frame: 1 px = 1 m. SE quay corner (1505,975) = mosaic px (2462,2322); bay quay bearing rotates the model by 27.8 deg.
    const GEO = { th: 0.4852, k: 0.55198, ax: 2462, ay: 2322, W: 4096, H: 3072 };
    const geoMat = new T.MeshBasicMaterial({ color: 0xffffff });
    const geoP = (() => {
      const c = Math.cos(GEO.th),
        s = Math.sin(GEO.th),
        dx = (GEO.W / 2 - GEO.ax) / GEO.k,
        dy = (GEO.H / 2 - GEO.ay) / GEO.k,
        mx = 1505 + dx * c + dy * s,
        my = 975 - dx * s + dy * c;
      const grp = new T.Group();
      grp.position.set(X(mx), -0.25, Z(my));
      grp.rotation.y = GEO.th;
      scene.add(grp);
      const m = new T.Mesh(
        new T.PlaneGeometry(GEO.W / GEO.k / S, GEO.H / GEO.k / S),
        geoMat,
      );
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      grp.add(m);
      return m;
    })();
    const LAY = {
      sat: { l: 'Satellite', url: __assets + 'sat.jpg', fade: '#314841', w: 0x2b4047 },
      map: { l: 'Map', url: __assets + 'map.jpg', fade: '#cbe7ff', w: 0x8fb9d8 },
      sch: { l: 'Schematic', w: 0x2b4047 },
    };
    const layTex = {},
      layLoad = {};
    let layer = 'sat';
    function loadLayer(k, cb) {
      if (layTex[k]) return cb();
      if (layLoad[k]) return;
      layLoad[k] = 1;
      const L = LAY[k],
        img = new Image();
      img.onload = () => {
        const sc = Math.min(
            1,
            (renderer.capabilities.maxTextureSize || 4096) / img.width,
            mob ? 0.5 : 1,
          ),
          c = document.createElement('canvas');
        c.width = Math.round(img.width * sc);
        c.height = Math.round(img.height * sc);
        const g = c.getContext('2d'),
          W = c.width,
          H = c.height,
          f = W * 0.08;
        g.drawImage(img, 0, 0, W, H);
        const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
          const gr = g.createLinearGradient(x0, y0, x1, y1);
          gr.addColorStop(0, L.fade);
          gr.addColorStop(1, L.fade + '00');
          g.fillStyle = gr;
          g.fillRect(rx, ry, rw, rh);
        };
        edge(0, 0, f, 0, 0, 0, f, H);
        edge(W, 0, W - f, 0, W - f, 0, f, H);
        edge(0, 0, 0, f, 0, 0, W, f);
        edge(0, H, 0, H - f, 0, H - f, W, f);
        const t = new T.CanvasTexture(c);
        t.encoding = T.sRGBEncoding;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        layTex[k] = t;
        cb();
      };
      img.onerror = () => {
        layLoad[k] = 0;
        console.warn('layer image failed', L.url);
      };
      img.src = L.url;
    }
    function setLayer(k) {
      if (!LAY[k]) k = 'sat';
      layer = k;
      try {
        localStorage.setItem('apmLayer', k);
      } catch (e) {}
      document
        .querySelectorAll('#layers [data-l]')
        .forEach((b) => b.classList.toggle('on', b.dataset.l === k));
      const cur = document.querySelector('#layers .cur');
      if (cur) {
        cur.dataset.th = k;
        cur.querySelector('span').textContent = LAY[k].l;
      }
      wDay.copy(lin(LAY[k].w));
      if (k === 'sch') {
        schem.forEach((o) => (o.visible = true));
        geoP.visible = false;
        return;
      }
      loadLayer(k, () => {
        if (layer !== k) return;
        geoMat.map = layTex[k];
        geoMat.needsUpdate = true;
        geoP.visible = true;
        schem.forEach((o) => (o.visible = false));
      });
    }
    const wpos = water.geometry.attributes.position,
      wbase = Float32Array.from(wpos.array);

    /* ---------- buildings & props ---------- */
    const pickables = [yard],
      ents = [],
      lms = [],
      QX0 = X(1505),
      QZ0 = Z(975);
    const wall = M(0xf1efe9),
      roofB = M(0xa9c4e6),
      dark = M(0x3b4048),
      steel = M(0xd9dee3),
      olive = M(0xb9bf8f),
      yel = M(0xf2c230);
    function bldg(x0, y0, x1, y1, h, roof, o) {
      o = o || {};
      const w = (x1 - x0) / S,
        d = (y1 - y0) / S,
        cx = X((x0 + x1) / 2),
        cz = Z((y0 + y1) / 2),
        grp = new T.Group();
      grp.position.set(cx, 0, cz);
      if (o.rot) grp.rotation.y = o.rot;
      scene.add(grp);
      if (o.canopy) {
        box(w, 0.35, d, roof, 0, h, 0, grp);
        const nx = Math.max(2, Math.round(w / 3.2)),
          nz = Math.max(2, Math.round(d / 3.2));
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++)
            if (i === 0 || i === nx - 1 || o.allP)
              box(
                0.22,
                h,
                0.22,
                steel,
                -w / 2 + 0.3 + (i * (w - 0.6)) / (nx - 1),
                h / 2,
                -d / 2 + 0.3 + (j * (d - 0.6)) / (nz - 1),
                grp,
              );
        box(w + 0.05, 0.12, d + 0.05, lampMat, 0, h - 0.2, 0, grp).castShadow = false;
      } else {
        box(w, h, d, o.wall || wall, 0, h / 2, 0, grp);
        box(w + 0.3, 0.25, d + 0.3, roof, 0, h + 0.12, 0, grp);
        box(
          w + 0.04,
          Math.min(0.5, h * 0.2),
          d + 0.04,
          winMat,
          0,
          h * 0.58,
          0,
          grp,
        ).castShadow = false;
        for (let i = 0, n = Math.min(7, Math.floor((w * d) / 45) + 1); i < n; i++)
          box(
            0.8 + R() * 0.9,
            0.42,
            0.7 + R() * 0.5,
            steel,
            (R() - 0.5) * (w - 2.2),
            h + 0.45,
            (R() - 0.5) * (d - 2.2),
            grp,
          );
      }
      return grp;
    }
    const LM = [];
    function lm(name, px, py, h, dist, obj, rows, note) {
      const e = {
        kind: 'lm',
        name,
        sub: 'Terminal facility',
        p: new T.Vector3(X(px), 0, Z(py)),
        h,
        dist,
        r: 6,
        rows: () => rows,
        note,
      };
      e.pos = (v) => v.copy(e.p);
      ents.push(e);
      LM.push(e);
      if (obj) {
        obj.userData.ent = e;
        pickables.push(obj);
      }
      return e;
    }
    bldg(60, 632, 185, 668, 3, roofB);
    bldg(55, 722, 185, 760, 3, roofB);
    const pa = bldg(197, 617, 240, 770, 3.6, roofB);
    const gin = bldg(303, 663, 387, 703, 2.6, roofB, {
      canopy: true,
      rot: 0.94,
      allP: true,
    });
    const gout = bldg(322, 458, 368, 566, 2.8, dark, { canopy: true });
    const roadc = bldg(543, 474, 577, 536, 2.6, dark, { canopy: true });
    const admin = bldg(455, 400, 530, 462, 4.2, dark, { wall: M(0x5a606a) });
    const mr = bldg(85, 180, 275, 245, 4.6, olive);
    bldg(85, 150, 120, 180, 6.2, dark, { wall: M(0x5a606a) });
    {
      const s = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 4.5, 12), steel);
      s.position.set(X(88), 2.25, Z(262));
      s.castShadow = true;
      scene.add(s);
    }
    const rg = bldg(1000, 640, 1032, 702, 3.2, dark, { wall: M(0x5a606a) });
    const cus = bldg(226, 470, 246, 480, 1.6, dark);
    {
      const g = mergeBoxes([
        [0.2, 2.6, 0.2, 0, 1.3, -2.6],
        [0.2, 2.6, 0.2, 0, 1.3, 2.6],
        [0.25, 0.25, 5.4, 0, 2.6, 0],
      ]);
      [
        [440, 625, 0.35],
        [235, 512, 0],
        [120, 815, 0],
        [95, 512, 0],
      ].forEach((a) => {
        const m = new T.Mesh(g, yel);
        m.position.set(X(a[0]), 0, Z(a[1]));
        m.rotation.y = a[2];
        m.castShadow = true;
        scene.add(m);
      });
    }
    [
      [110, 800],
      [110, 830],
      [130, 800],
      [130, 830],
    ].forEach((a) => box(0.5, 0.9, 0.5, M(0x39d353), X(a[0]), 0.45, Z(a[1])));
    {
      const sign = (t, x, y, z, w, h, bg, fg, th) =>
        [0, Math.PI].forEach((o) => {
          const l = label(t, w, h, bg, fg);
          l.position.set(x + Math.sin(th + o) * 0.05, y, z + Math.cos(th + o) * 0.05);
          l.rotation.y = th + o;
          scene.add(l);
        });
      sign(
        'ENTRANCE',
        X(120),
        3.25,
        Z(815),
        5.4,
        1,
        '#16a34a',
        '#ffffff',
        -Math.PI / 2,
      );
      sign('EXIT', X(95), 3.25, Z(512), 5.4, 1, '#dc2626', '#ffffff', Math.PI / 2);
      sign(
        'GATE IN · UNLOCK PINS',
        X(345) - 2.9,
        3.5,
        Z(683) + 4.05,
        9,
        0.85,
        '#16a34a',
        '#ffffff',
        -0.62,
      );
      sign(
        'GATE OUT · LOCK PINS',
        X(368) + 0.3,
        3.7,
        Z(512),
        10,
        0.85,
        '#dc2626',
        '#ffffff',
        Math.PI / 2,
      );
      sign(
        'ROADABILITY',
        X(577) + 0.3,
        3.45,
        Z(505),
        7,
        0.8,
        '#f4d21f',
        '#141414',
        Math.PI / 2,
      );
      sign('CUSTOMS', X(235), 3.2, Z(512), 5.4, 0.8, '#1d4ed8', '#ffffff', Math.PI / 2);
      sign('OCR', X(440), 3.15, Z(625), 3, 0.75, '#f4d21f', '#141414', -1.22);
    }
    lm(
      'Entrance · Gate In',
      338,
      690,
      5,
      95,
      gin,
      [
        ['Function', 'Inbound gate + pin station'],
        ['Flow', 'Inbound (yellow on the gate map)'],
        ['Trucks in plaza', () => trucks.filter((t) => t.active && t.si <= 1).length],
      ],
      'Unlock your pins here and now — not inside the terminal.',
    );
    lm('Port Authority & SeaLink Offices', 170, 690, 6, 110, pa, [
      ['Function', 'Port Authority offices · SeaLink driver registration'],
      ['Access', 'Landside, before Gate In'],
    ]);
    lm('OCR Portal', 440, 625, 5, 70, null, [
      ['Function', 'Optical character recognition of container, chassis and plate'],
      ['Scans today', () => stat.ocr],
    ]);
    lm("Driver's Assistance Parking", 615, 563, 3, 90, null, [
      ['Function', 'Trouble-ticket parking for drivers'],
      ['Capacity', '62 truck slots'],
    ]);
    lm(
      'Roadability',
      560,
      505,
      5,
      80,
      roadc,
      [
        ['Lanes 1 – 3', 'Chassis repair only (keep right)'],
        ['Lanes 4 – 11', 'All empties / all loads (keep left)'],
        ['Lane 12', 'Secondary inspection'],
        ['Flagged today', () => stat.flag],
      ],
      'All containers must pin before Customs.',
    );
    lm(
      'Exit · Gate Out',
      345,
      512,
      5,
      95,
      gout,
      [
        ['Function', 'Outbound gate + pin station'],
        ['Flow', 'Outbound loads (red) · empties (blue)'],
        ['Trucks released', () => stat.gate],
      ],
      'Lock your pins here and now — not on the street.',
    );
    lm('Customs (RPM)', 235, 490, 4, 70, cus, [
      ['Function', 'Radiation portal monitor · CBP exam referral'],
      ['Dwell', '≈ 40 s per truck'],
    ]);
    lm('Maintenance & Repair', 180, 212, 7, 110, mr, [
      ['Function', 'Equipment workshop'],
      ['RTGs in service', () => gantries.length + ' / ' + gantries.length],
    ]);
    lm('Chassis Yard', 200, 395, 3, 100, null, [
      ['Function', 'Chassis pool · pick-up and termination'],
      ['Chassis on hand', '148'],
    ]);
    lm('Reefer Garage', 1016, 671, 5, 90, rg, [
      ['Function', 'Reefer pre-trip inspection, genset mounting'],
      [
        'Plugs monitored',
        () =>
          blocks.filter((b) => b.type === 'reefer').reduce((a, b) => a + count(b), 0),
      ],
    ]);
    lm('Empty Depot', 660, 425, 4, 90, null, [
      ['Function', 'Empty return and pick-up (reach stacker)'],
      [
        'Empties on hand',
        () => ['MT1', 'MT2', 'MT3'].reduce((a, n) => a + count(byName[n]), 0),
      ],
    ]);
    lm('Admin · Marine Office', 492, 431, 6, 80, admin, [
      ['Function', 'Terminal administration and clerical services'],
    ]);
    const marine = bldg(1088, 944, 1124, 968, 3.6, dark, { wall: M(0x5a606a) });
    lm(
      'Marine Building',
      1106,
      956,
      6,
      80,
      marine,
      [
        ['Function', 'Marine operations office'],
        ['Drivers', 'Restrooms on 1st floor · vending on 2nd floor'],
        ['Food truck', 'Outside · service may vary'],
      ],
      'Driver facility locations are approximate.',
    );
    lm('Driver restrooms · east', 1458, 410, 3, 70, null, [
      ['Facility', 'Public restrooms for drivers'],
      ['Location', 'East side, by the G800 rows (approximate)'],
    ]);
    lm('Driver restrooms · south', 870, 958, 3, 70, null, [
      ['Facility', 'Public restrooms for drivers'],
      ['Location', 'South edge, below the G300 rows (approximate)'],
    ]);
    lm('Food truck', 402, 452, 3, 70, null, [
      ['Facility', 'Food truck'],
      ['Location', 'By Gate Out (approximate) · service may vary'],
    ]);
    lm('McLester St', 22, 330, 2, 120, null, [
      ['Function', 'Public road · terminal entrance and exit'],
      [
        'Queue outside gate',
        () => trucks.filter((t) => t.active && t.si === 0).length + ' trucks',
      ],
    ]);
    // instanced props
    function inst(geo, mat, arr, shadow) {
      const m = new T.InstancedMesh(geo, mat, arr.length);
      arr.forEach((a, i) => {
        dum.position.set(a[0], a[1], a[2]);
        dum.rotation.set(0, a[3] || 0, 0);
        const s = a[4] || 1;
        dum.scale.set(s, s, s);
        dum.updateMatrix();
        m.setMatrixAt(i, dum.matrix);
        if (a[5] != null) m.setColorAt(i, tc.setHex(a[5]).convertSRGBToLinear());
      });
      m.castShadow = !!shadow;
      m.receiveShadow = true;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    }
    {
      const tr = [],
        TC = [0x6b7a45, 0x7a6a3a, 0x8a6b35, 0x5c6e42, 0x6f5a34];
      for (let i = 0; i < 70; i++) {
        const u = R(),
          v = R();
        let x = 45 + u * 520,
          y = 885 + v * 85;
        if (y < 890 + (x - 380) * 0.39 && x > 380) continue;
        tr.push([X(x), 1.6, Z(y), 0, 0.7 + R() * 0.7, pick(TC)]);
      }
      for (let i = 0; i < 46; i++)
        tr.push([
          X(-12 - R() * 80),
          1.6,
          Z(GY0 + R() * (GY1 - GY0)),
          0,
          0.7 + R() * 0.8,
          pick(TC),
        ]);
      const ico = new T.IcosahedronGeometry(1.15, 0);
      ico.scale(1, 1.2, 1);
      ico.translate(0, 0.5, 0);
      const tg = new T.CylinderGeometry(0.1, 0.14, 1.7, 5);
      tg.translate(0, -0.8, 0);
      inst(mergeG([ico, tg]), M(0xffffff, { flatShading: true }), tr, true);
      const cars = [],
        cc = [0xe5e7eb, 0x334155, 0xb91c1c, 0x1d4ed8, 0x9ca3af, 0x111827];
      for (let x = 74; x < 398; x += 5)
        if (R() < 0.7) cars.push([X(x + 2.5), 0.2, Z(333), Math.PI / 2, 1, pick(cc)]);
      for (let x = 282; x < 398; x += 5)
        if (R() < 0.6)
          cars.push([
            X(x + 2.5),
            0.2,
            Z(272 + (R() < 0.5 ? 0 : 16)),
            Math.PI / 2,
            1,
            pick(cc),
          ]);
      for (let x = 1052; x < 1188; x += 7)
        if (R() < 0.5) cars.push([X(x + 3.5), 0.2, Z(670), Math.PI / 2, 1, pick(cc)]);
      inst(new T.BoxGeometry(0.85, 0.36, 0.4), M(0xffffff), cars, true);
      const ch = [];
      for (let x = 76; x < 324; x += 6.5)
        [372, 419].forEach((y) => {
          if (R() < 0.72) ch.push([X(x + 3.2), 0.3, Z(y), Math.PI / 2]);
        });
      for (let x = 482; x < 1250; x += 9)
        [55, 109].forEach((y) => {
          if (R() < 0.45) ch.push([X(x + 4.5), 0.3, Z(y), Math.PI / 2]);
        });
      for (let x = 498; x < 735; x += 8)
        [546, 582].forEach((y) => {
          if (R() < 0.3) ch.push([X(x + 4), 0.3, Z(y), Math.PI / 2]);
        });
      inst(new T.BoxGeometry(2.5, 0.1, 0.44), M(0x2f343b), ch, true);
    }
    const masts = [];
    [AW - 12, A1, A2, A3].forEach((x, k) => {
      for (let y = 205; y <= 930; y += k ? 104 : 145) masts.push([X(x + 7), Z(y + 30)]);
    });
    [
      [60, 845],
      [270, 780],
      [390, 590],
      [300, 440],
      [150, 300],
      [330, 300],
      [620, 470],
      [1440, 300],
      [1440, 520],
      [1440, 760],
      [1180, 918],
      [1400, 918],
      [700, 90],
      [1000, 90],
      [40, 512],
      [40, 815],
    ].forEach((a) => masts.push([X(a[0]), Z(a[1])]));
    inst(
      new T.CylinderGeometry(0.1, 0.16, 9, 6),
      steel,
      masts.map((a) => [a[0], 4.5, a[1]]),
      true,
    );
    inst(
      new T.BoxGeometry(1.1, 0.22, 1.1),
      lampMat,
      masts.map((a) => [a[0], 9.1, a[1]]),
    );
    const glowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d'),
        gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,225,170,.9)');
      gr.addColorStop(0.35, 'rgba(255,205,140,.35)');
      gr.addColorStop(1, 'rgba(255,190,120,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      return new T.CanvasTexture(c);
    })();
    const glowMat = new T.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    {
      const pg = new T.PlaneGeometry(34, 34);
      pg.rotateX(-Math.PI / 2);
      const gl = inst(
        pg,
        glowMat,
        masts.map((a) => [a[0], 0.07, a[1]]),
      );
      gl.receiveShadow = false;
      gl.renderOrder = 2;
    }
    // quay furniture and perimeter fence
    {
      const bo = [],
        fe = [];
      for (let y = 182; y < 970; y += 22) {
        bo.push([QX0 - 0.5, 0.15, Z(y)]);
        fe.push([QX0 + 0.13, -0.55, Z(y + 11)]);
      }
      for (let x = 1140; x < 1500; x += 22) {
        bo.push([X(x), 0.15, QZ0 - 0.5]);
        fe.push([X(x + 11), -0.55, QZ0 + 0.13, Math.PI / 2]);
      }
      inst(new T.CylinderGeometry(0.13, 0.17, 0.3, 8), dark, bo, true);
      inst(new T.BoxGeometry(0.26, 1.1, 0.8), M(0x18181a), fe);
      const fm = M(0xaab0b6, { transparent: true, opacity: 0.5 });
      [
        [52, -55, 52, 455],
        [52, 560, 52, 780],
        [52, 850, 52, 878],
        [52, -55, 1500, -55],
      ].forEach((a) => {
        const w = Math.max(0.06, (a[2] - a[0]) / S),
          d = Math.max(0.06, (a[3] - a[1]) / S);
        const m = box(w, 0.55, d, fm, X((a[0] + a[2]) / 2), 0.28, Z((a[1] + a[3]) / 2));
        m.castShadow = false;
      });
    }
    // reach stackers at the empty depot
    {
      const g = mergeBoxes([
        [1.6, 0.55, 0.8, 0, 0.5, 0],
        [0.6, 0.6, 0.6, -0.3, 1.05, 0],
        [2.6, 0.18, 0.18, 0.9, 1.5, 0, 0, 0.35],
        [0.3, 0.4, 0.9, -0.75, 0.2, 0],
        [0.3, 0.4, 0.9, 0.6, 0.2, 0],
      ]);
      [
        [746, 412],
        [746, 440],
      ].forEach((a) => {
        const m = new T.Mesh(g, M(0xd1422f));
        m.position.set(X(a[0]), 0, Z(a[1]));
        m.rotation.y = Math.PI;
        m.castShadow = true;
        scene.add(m);
      });
    }

    /* ---------- sequencer ---------- */
    function tickSeq(q, dt) {
      while (q.i < q.steps.length) {
        const s = q.steps[q.i];
        if (!s.on) {
          s.on = true;
          if (s.init) s.init(s);
        }
        q.t += dt;
        const k = s.d > 0 ? Math.min(1, q.t / s.d) : 1;
        if (s.fn) s.fn(ease(k));
        if (k < 1) return true;
        if (s.done) s.done();
        q.i++;
        q.t = 0;
      }
      return false;
    }
    const mv = (o, key, to, spd, min) => ({
      init(s) {
        s.a = o[key];
        s.b = typeof to === 'function' ? to() : to;
        s.d = Math.abs(s.b - s.a) / spd + (min || 0.15);
      },
      fn(k) {
        o[key] = lerp(this.a, this.b, k);
      },
      d: 1,
    });
    const wait = (d) => ({ d });
    const act = (f) => ({ d: 0, done: f });

    /* ---------- yard gantries (RTG) ---------- */
    const GH = 3.4,
      GS = 4.9,
      GTOP = 2.92,
      gantries = [];
    const gFrame = mergeG(
      [
        mergeBoxes([
          [0.16, GH, 0.16, 0.75, GH / 2, GS / 2],
          [0.16, GH, 0.16, -0.75, GH / 2, GS / 2],
          [0.16, GH, 0.16, 0.75, GH / 2, -GS / 2],
          [0.16, GH, 0.16, -0.75, GH / 2, -GS / 2],
          [2.3, 0.2, 0.26, 0, 0.42, GS / 2],
          [2.3, 0.2, 0.26, 0, 0.42, -GS / 2],
          [1, 0.46, 0.36, 0, 0.76, GS / 2 + 0.04],
          [0.5, 0.4, 0.3, 0.3, 0.72, -GS / 2 - 0.04],
          [0.2, 0.24, GS + 0.3, 0.6, GH, 0],
          [0.2, 0.24, GS + 0.3, -0.6, GH, 0],
          [1.4, 0.14, 0.14, 0, GH, GS / 2],
          [1.4, 0.14, 0.14, 0, GH, -GS / 2],
        ]),
      ].concat(
        [-0.98, -0.6, 0.6, 0.98].reduce(
          (a, x) =>
            a.concat([
              cyl(0.17, 0.2, x, 0.17, GS / 2),
              cyl(0.17, 0.2, x, 0.17, -GS / 2),
            ]),
          [],
        ),
      ),
    );
    function label(txt, w, h, bg, fg) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = Math.round((512 * h) / w);
      const g = c.getContext('2d');
      g.fillStyle = bg;
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = fg;
      g.font = '800 ' + Math.round(c.height * 0.66) + 'px system-ui,Arial,sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(txt, 256, c.height * 0.54);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }),
      );
    }
    const gMat = M(0x9ecad6, { roughness: 0.5, metalness: 0.2 }),
      trMat = M(0x1fa3c7),
      cabGeo = new T.BoxGeometry(1, 0.3, 0.62),
      sprGeo = new T.BoxGeometry(2.3, 0.07, 0.44),
      cblGeo = new T.BoxGeometry(0.05, 1, 0.05),
      contGeo = contBox();
    function mkGantry(b) {
      const num = 8031 + gantries.length,
        g = {
          b,
          num,
          kind: 'rtg',
          name: 'RTG ' + num,
          sub: 'Rubber-tyred gantry · assigned to ' + b.name,
          x: bayA(b, ri(0, b.bays - 1)),
          tz: 0,
          hy: GTOP,
          seq: null,
          status: 'Idle',
          moves: b.moves,
          dist: 60,
          r: 3.6,
          moving: true,
        };
      g.zc = b.cc - 0.1;
      g.grp = new T.Group();
      g.grp.position.set(g.x, 0, g.zc);
      scene.add(g.grp);
      const f = new T.Mesh(gFrame, gMat);
      f.castShadow = true;
      g.grp.add(f);
      g.tro = new T.Group();
      g.tro.position.y = GH;
      g.grp.add(g.tro);
      g.tro.add(new T.Mesh(cabGeo, trMat));
      box(0.32, 0.34, 0.32, wall, -0.25, -0.34, 0.62, g.tro);
      g.cbl = new T.Mesh(cblGeo, dark);
      g.tro.add(g.cbl);
      g.spr = new T.Mesh(sprGeo, yel);
      g.tro.add(g.spr);
      g.held = new T.Mesh(contGeo, CM());
      g.held.position.y = -(0.035 + CH / 2);
      g.held.visible = false;
      g.held.castShadow = true;
      g.spr.add(g.held);
      [-1, 1].forEach((k) => {
        const l = label('RTG ' + num, 1.9, 0.3, '#9ecad6', '#16323a');
        l.position.set(k * 0.715, GH, 0);
        l.rotation.y = (k * Math.PI) / 2;
        g.grp.add(l);
      });
      {
        const sg = label(b.name, 1, 0.46, '#f4d21f', '#141414'),
          sx = b.a0 - 1,
          sz = b.laneC + 0.85;
        sg.position.set(sx, 1.45, sz);
        sg.rotation.y = -Math.PI / 2;
        scene.add(sg);
        box(0.07, 1.3, 0.07, steel, sx, 0.65, sz);
        box(0.42, 0.42, 0.42, yel, sx, 0.21, sz);
      }
      g.grp.userData.ent = g;
      pickables.push(g.grp);
      g.pos = (v) => v.set(g.x, 0, g.zc);
      g.rows = () => [
        ['Machine no.', num],
        ['Assigned row', b.name],
        ['Stack', '6 wide · up to ' + b.maxT + ' high · truck lane under the crane'],
        ['Status', g.status],
        ['Moves today', g.moves],
        ['Trucks waiting', b.queue.length],
        [
          'Position',
          'Bay ' +
            String(Math.round((g.x - b.a0 - b.pad - BP / 2) / BP) + 1).padStart(2, '0'),
        ],
      ];
      ents.push(g);
      gantries.push(g);
      b.gantry = g;
      return g;
    }
    blocks.filter((b) => b.lane).forEach(mkGantry);
    function updGantry(g, dt) {
      const b = g.b;
      if (!g.seq && b.queue.length) {
        const t = b.queue[0],
          bay = t.bay,
          bx = bayA(b, bay),
          lz = b.laneC - g.zc,
          pickup = !t.loadedIn;
        let row = 0;
        if (pickup) {
          for (let r = 0; r < b.rows; r++)
            if (b.stk[bay][r].length > b.stk[bay][row].length) row = r;
        } else {
          for (let r = 0; r < b.rows; r++)
            if (b.stk[bay][r].length < b.stk[bay][row].length) row = r;
        }
        if (
          pickup &&
          t.target != null &&
          cB[t.target] === b.idx &&
          cBay[t.target] === bay
        ) {
          row = cRow[t.target];
          const sk = b.stk[bay][row],
            ix = sk.indexOf(t.target);
          if (ix >= 0 && ix < sk.length - 1) {
            const top = sk[sk.length - 1],
              ct = cCol[top],
              cx = cCol[t.target];
            sk[ix] = top;
            sk[sk.length - 1] = t.target;
            placeInst(top, b, bay, row, ix, ct);
            placeInst(t.target, b, bay, row, sk.length - 1, cx);
            if (drv && drv.t === t) slotPos(b, bay, row, sk.length - 1, drv.e.p);
          }
        }
        const rz = b.c0 + row * RP - g.zc,
          h = b.stk[bay][row].length,
          yTruck = TB + CH + 0.03;
        g.status = (pickup ? 'Loading ' : 'Unloading ') + t.name;
        const st = [mv(g, 'x', bx, 3.2, 0.2)];
        if (pickup) {
          const tier = Math.max(0, h - 1);
          st.push(
            mv(g, 'tz', rz, 2.4),
            mv(g, 'hy', tier * TP + CH + 0.05, 2.6),
            act(() => {
              let col = t.ccol;
              if (h > 0) {
                const id = b.stk[bay][row].pop();
                col = cCol[id];
                hideInst(id);
                used--;
              }
              if (drv && drv.t === t) drvLoaded(t);
              t.ccol = col;
              g.held.material.color.copy(lin(col));
              g.held.visible = true;
            }),
            mv(g, 'hy', GTOP, 2.6),
            mv(g, 'tz', lz, 2.4),
            mv(g, 'hy', yTruck, 2.6),
            act(() => {
              g.held.visible = false;
              t.setLoad(true);
            }),
            mv(g, 'hy', GTOP, 3),
          );
        } else {
          const tier = Math.min(h, b.maxT);
          st.push(
            mv(g, 'tz', lz, 2.4),
            mv(g, 'hy', yTruck, 2.6),
            act(() => {
              t.setLoad(false);
              g.held.material.color.copy(lin(t.ccol));
              g.held.visible = true;
            }),
            mv(g, 'hy', GTOP, 2.6),
            mv(g, 'tz', rz, 2.4),
            mv(g, 'hy', tier * TP + CH + 0.05, 2.6),
            act(() => {
              g.held.visible = false;
              if (tier < b.maxT && free.length) {
                const id = free.pop();
                placeInst(id, b, bay, row, tier, t.ccol);
                b.stk[bay][row].push(id);
                used++;
              }
            }),
            mv(g, 'hy', GTOP, 3),
          );
        }
        st.push(
          act(() => {
            t.released = true;
            b.queue.shift();
            g.moves++;
            stat.moves++;
            g.status = 'Idle';
          }),
        );
        g.seq = { steps: st, i: 0, t: 0 };
      }
      if (g.seq && !tickSeq(g.seq, dt)) g.seq = null;
      g.grp.position.x = g.x;
      g.tro.position.z = g.tz;
      const L = GH - g.hy;
      g.spr.position.y = -L;
      g.cbl.scale.y = Math.max(0.01, L);
      g.cbl.position.y = -L / 2;
    }

    /* ---------- berths, vessels, STS cranes ---------- */
    const QX = X(1505),
      QZ = Z(975),
      ships = [],
      cranes = [];
    const berthE = new T.Group();
    berthE.position.set(QX, 0, 0);
    scene.add(berthE);
    const berthS = new T.Group();
    berthS.position.set(X(1330), 0, QZ);
    berthS.rotation.y = -Math.PI / 2;
    scene.add(berthS);
    const SB = 15,
      SR = 12,
      ST = 5,
      sGeo = contBox(true),
      SL = 62,
      rowX = (j) => 4.5 + (j - (SR - 1) / 2) * 0.54,
      sbayZ = (i) => -SL / 2 + 9 + i * BP;
    const hullGeo = (() => {
      const s = new T.Shape(),
        L = SL / 2,
        b = 3.7;
      s.moveTo(-L, -b);
      s.lineTo(L - 8, -b);
      s.lineTo(L, 0);
      s.lineTo(L - 8, b);
      s.lineTo(-L, b);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.rotateY(Math.PI / 2);
      g.translate(0, -1.6, 0);
      return g;
    })();
    function mkShip(name, berth, z, o) {
      const s = Object.assign(
        {
          kind: 'ship',
          name,
          sub: 'Container vessel',
          berthG: berth,
          z0: z,
          state: 'berthed',
          ht: [],
          dist: 150,
          r: 30,
          moving: true,
          timer: 0,
        },
        o,
      );
      s.grp = new T.Group();
      s.grp.position.set(4.5, 0, z);
      berth.add(s.grp);
      const h = new T.Mesh(hullGeo, M(s.hull || 0x1f3550));
      h.castShadow = h.receiveShadow = true;
      s.grp.add(h);
      box(7.6, 0.12, SL - 9, M(0x8b2f25), 0, 1.98, -3.5, s.grp);
      box(6.6, 5.4, 3, wall, 0, 4.7, SL / 2 - 6, s.grp);
      box(6.8, 0.5, 3.1, winMat, 0, 6.6, SL / 2 - 6, s.grp).castShadow = false;
      box(1.4, 2.6, 1.6, M(s.fun || 0xf59e0b), 0, 8.6, SL / 2 - 4.2, s.grp);
      {
        const bt = hullGeo.clone();
        bt.scale(1.006, 0.3, 1.003);
        bt.translate(0, -1.12, 0);
        s.grp.add(new T.Mesh(bt, M(0x6e1d18)));
        box(9, 0.4, 1.6, wall, 0, 7.3, SL / 2 - 7, s.grp);
        box(0.14, 2.4, 0.14, steel, 0, 8.7, SL / 2 - 7.3, s.grp);
        box(1.6, 0.1, 0.16, steel, 0, 9.6, SL / 2 - 7.3, s.grp);
        box(0.14, 3, 0.14, steel, 0, 3.5, -SL / 2 + 2.5, s.grp);
        box(2.4, 0.5, 2, wall, 0, 2.3, -SL / 2 + 5.5, s.grp);
        for (let i = 0; i <= SB; i += 3)
          box(7.3, 0.9, 0.12, steel, 0, 2.5, sbayZ(i) - BP / 2, s.grp);
        const mp = [],
          ml = (x0, y0, z0, x1, y1, z1) => mp.push(x0, y0, z0, x1, y1, z1);
        ml(-3, 1.9, -SL / 2 + 4, -5.1, 0.2, -SL / 2 - 4);
        ml(-3.4, 1.9, -SL / 2 + 9, -5.1, 0.2, -SL / 2 + 16);
        ml(-3.6, 1.9, SL / 2 - 2, -5.1, 0.2, SL / 2 + 6);
        ml(-3.6, 1.9, SL / 2 - 6, -5.1, 0.2, SL / 2 - 14);
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3));
        s.moor = new T.LineSegments(mg, new T.LineBasicMaterial({ color: 0x2a2a2a }));
        s.grp.add(s.moor);
      }
      s.inst = new T.InstancedMesh(sGeo, CM(), SB * SR * ST);
      s.inst.castShadow = true;
      s.inst.frustumCulled = false;
      s.inst.position.x = -4.5;
      s.grp.add(s.inst);
      s.col = [];
      s.fill = () => {
        s.ht = [];
        for (let i = 0; i < SB; i++) {
          const row = [];
          for (let j = 0; j < SR; j++) {
            const hh = ri(2, ST);
            row.push(hh);
            for (let t = 0; t < ST; t++) s.set(i, j, t, t < hh ? pick(PAL) : null);
          }
          s.ht.push(row);
        }
      };
      s.set = (i, j, t, col) => {
        const id = (i * SR + j) * ST + t;
        if (col == null) s.inst.setMatrixAt(id, ZERO);
        else {
          dum.position.set(rowX(j), 2.06 + CH / 2 + t * TP, sbayZ(i));
          dum.rotation.set(0, 0, 0);
          dum.scale.set(1, 1, 1);
          dum.updateMatrix();
          s.inst.setMatrixAt(id, dum.matrix);
          s.inst.setColorAt(
            id,
            tc.setHex(col).convertSRGBToLinear().multiplyScalar(jit(id)),
          );
          s.col[id] = col;
        }
        s.inst.instanceMatrix.needsUpdate = true;
        if (s.inst.instanceColor) s.inst.instanceColor.needsUpdate = true;
      };
      s.fill();
      s.grp.userData.ent = s;
      pickables.push(s.grp);
      s.pos = (v) => s.grp.getWorldPosition(v);
      s.rows = () => [
        [
          'Status',
          s.state === 'berthed'
            ? 'Alongside · working'
            : s.state === 'arr'
              ? 'Arriving with tug'
              : s.state === 'dep'
                ? 'Departing'
                : 'At sea',
        ],
        ['Berth', s.bname],
        ['IMO', s.imo],
        ['Service', s.svc],
        ['LOA / beam', '299 m / 40 m'],
        ['Moves', s.done + ' / ' + s.plan],
        [
          'Cranes',
          cranes
            .filter((c) => c.ship === s)
            .map((c) => c.name)
            .join(', '),
        ],
        ['ETD', s.etd],
      ];
      s.prog = () => s.done / s.plan;
      ents.push(s);
      ships.push(s);
      return s;
    }
    const shipA = mkShip('NORDIC HARRIER', berthE, Z(360), {
      bname: 'E-1',
      imo: '9461207',
      svc: 'TA2 · North Europe',
      plan: 2140,
      done: 1182,
      etd: 'Wed 03:30',
    });
    const shipB = mkShip('ATLANTIC SPUR', berthE, Z(760), {
      bname: 'E-2',
      imo: '9583341',
      svc: 'ECSA · East Coast S. America',
      plan: 1675,
      done: 402,
      etd: 'Wed 14:00',
      hull: 0x2b4a3a,
      fun: 0xe5e7eb,
    });
    const shipC = mkShip('KILL VAN KULL EXPRESS', berthS, 0, {
      bname: 'S-1',
      imo: '9710458',
      svc: 'MECL · Middle East / India',
      plan: 1890,
      done: 1433,
      etd: 'Tue 22:15',
      hull: 0x4a2530,
      fun: 0x60a5fa,
    });
    {
      const tug = new T.Group();
      tug.add(
        new T.Mesh(
          mergeBoxes([
            [2.2, 1.4, 5, 0, -0.3, 0],
            [1.5, 1.3, 2, 0, 1, -0.4],
            [0.5, 1, 0.5, 0, 2, 0.3],
          ]),
          M(0xc2410c),
        ),
      );
      tug.position.set(7, 0, -SL / 2 + 4);
      tug.visible = false;
      shipC.grp.add(tug);
      shipC.tug = tug;
    }
    const CTOP = 8.3,
      stsMat = M(0x3f6ea6, { roughness: 0.5, metalness: 0.2 });
    const stsFrame = mergeBoxes(
      [
        [0.45, 8, 0.45, 3, 4, 1.7],
        [0.45, 8, 0.45, 3, 4, -1.7],
        [0.45, 8, 0.45, -3, 4, 1.7],
        [0.45, 8, 0.45, -3, 4, -1.7],
        [0.4, 0.4, 3.9, 3, 5, 0],
        [0.4, 0.4, 3.9, -3, 5, 0],
        [6.4, 0.4, 0.4, 0, 8, 1.7],
        [6.4, 0.4, 0.4, 0, 8, -1.7],
        [21.5, 0.5, 0.45, 2.25, 9.3, 0.95],
        [21.5, 0.5, 0.45, 2.25, 9.3, -0.95],
        [0.35, 4.2, 0.35, 2.4, 11.4, 0.95],
        [0.35, 4.2, 0.35, 2.4, 11.4, -0.95],
        [0.35, 0.35, 2.2, 2.4, 13.5, 0],
        [0.3, 0.3, 2.2, 12.8, 9.3, 0],
        [0.3, 0.3, 2.2, -8.3, 9.3, 0],
        [10.4, 0.14, 0.14, 7.6, 11.5, 0.95, 0, -0.39],
        [10.4, 0.14, 0.14, 7.6, 11.5, -0.95, 0, -0.39],
        [11.2, 0.14, 0.14, -2.85, 11.5, 0.95, 0, 0.37],
        [11.2, 0.14, 0.14, -2.85, 11.5, -0.95, 0, 0.37],
        [0.5, 0.5, 4.7, 3, 0.55, 0],
        [0.5, 0.5, 4.7, -3, 0.55, 0],
        [0.6, 0.3, 1.3, 3, 0.15, 2.2],
        [0.6, 0.3, 1.3, 3, 0.15, -2.2],
        [0.6, 0.3, 1.3, -3, 0.15, 2.2],
        [0.6, 0.3, 1.3, -3, 0.15, -2.2],
        [6.7, 0.2, 0.2, 0, 6.5, 1.7, 0, 0.4636],
        [6.7, 0.2, 0.2, 0, 6.5, -1.7, 0, -0.4636],
        [0.3, 0.3, 3.9, 3, 8, 0],
        [0.3, 0.3, 3.9, -3, 8, 0],
      ].concat([-5, -2, 1, 4, 7, 10].map((x) => [0.2, 0.2, 2.1, x, 9.3, 0])),
    );
    const sSpr = new T.BoxGeometry(0.46, 0.08, 2.3),
      sTro = new T.BoxGeometry(1.5, 0.35, 1.5);
    function mkCrane(n, ship, bay) {
      const c = {
        kind: 'sts',
        name: 'STS-0' + n,
        sub: 'Ship-to-shore crane',
        ship,
        bay,
        tx: 0,
        hy: CTOP,
        mode: n % 2 ? 'dis' : 'load',
        seq: null,
        status: 'Idle',
        moves: ri(60, 210),
        rate: ri(26, 33),
        buf: [0, 0, 0, 0],
        bm: [],
        bcol: [],
        dist: 95,
        r: 6,
        moving: false,
      };
      c.grp = new T.Group();
      c.grp.position.set(-4, 0, ship.z0 + sbayZ(bay));
      ship.berthG.add(c.grp);
      const f = new T.Mesh(stsFrame, stsMat);
      f.castShadow = true;
      c.grp.add(f);
      box(3.2, 1.6, 2.3, wall, -4, 10.4, 0, c.grp);
      box(0.5, 0.3, 2.3, lampMat, 6, 9, 0, c.grp).castShadow = false;
      box(0.5, 0.3, 2.3, lampMat, -2, 8.7, 0, c.grp).castShadow = false;
      box(0.22, 0.22, 0.22, tailMat, 2.4, 13.8, 0, c.grp).castShadow = false;
      c.tro = new T.Group();
      c.tro.position.y = 9;
      c.grp.add(c.tro);
      c.tro.add(new T.Mesh(sTro, yel));
      box(0.7, 0.6, 0.6, M(0xf8fafc), 0.2, -0.5, -1, c.tro);
      c.cbl = new T.Mesh(cblGeo, dark);
      c.tro.add(c.cbl);
      c.spr = new T.Mesh(sSpr, yel);
      c.tro.add(c.spr);
      c.held = new T.Mesh(sGeo, CM());
      c.held.position.y = -(0.04 + CH / 2);
      c.held.visible = false;
      c.held.castShadow = true;
      c.spr.add(c.held);
      for (let k = 0; k < 4; k++) {
        const m = new T.Mesh(sGeo, CM());
        m.position.set(k % 2 ? -5.9 : -5.2, CH / 2 + 0.02 + (k >> 1) * TP, 0);
        m.visible = false;
        m.castShadow = true;
        c.grp.add(m);
        c.bm.push(m);
      }
      c.grp.userData.ent = c;
      pickables.push(c.grp);
      c.pos = (v) => c.grp.getWorldPosition(v);
      c.rows = () => [
        ['Vessel', ship.name],
        ['Status', c.status],
        ['Mode', c.mode === 'dis' ? 'Discharge' : 'Load'],
        ['Ship bay', String(bay * 2 + 3).padStart(2, '0')],
        ['Moves today', c.moves],
        ['Productivity', c.rate + ' moves/hr'],
      ];
      ents.push(c);
      cranes.push(c);
      return c;
    }
    [
      [shipA, 2],
      [shipA, 7],
      [shipA, 12],
      [shipB, 4],
      [shipB, 10],
      [shipC, 3],
      [shipC, 10],
    ].forEach((a, i) => mkCrane(i + 1, a[0], a[1]));
    lm('East Berth', 1485, 560, 14, 190, null, [
      ['Quay', 'East face · berths E-1 and E-2'],
      ['Cranes', 'STS-01 … STS-05'],
      [
        'Vessels alongside',
        () => ships.filter((s) => s.berthG === berthE && s.state === 'berthed').length,
      ],
    ]);
    lm('South Berth', 1330, 955, 14, 170, null, [
      ['Quay', 'South face · berth S-1'],
      ['Cranes', 'STS-06, STS-07'],
      ['Vessel', () => (shipC.state === 'berthed' ? shipC.name : 'Berth clear')],
    ]);
    function updCrane(c, dt) {
      const s = c.ship;
      if (!c.seq) {
        if (s.state !== 'berthed') {
          c.status = 'Idle · berth clear';
        } else if (wx.hold) {
          c.status = 'Wind hold';
        } else {
          const col = s.ht[c.bay],
            tot = col.reduce((a, b) => a + b, 0);
          if (c.mode === 'dis' && tot <= 16) c.mode = 'load';
          else if (c.mode === 'load' && tot >= 50) c.mode = 'dis';
          const bx = (k) => (k % 2 ? -5.9 : -5.2),
            by = (k) => (k >> 1) * TP + CH + 0.06;
          let r = ri(0, SR - 1);
          if (c.mode === 'dis') {
            for (let j = 0; j < SR; j++) if (col[j] > col[r]) r = j;
            let k = c.buf.indexOf(0);
            if (k < 0) {
              c.buf = [0, 0, 0, 0];
              c.bm.forEach((m) => (m.visible = false));
              k = 0;
            }
            const tier = col[r] - 1;
            let colr = 0;
            c.status = 'Discharging';
            c.seq = {
              i: 0,
              t: 0,
              steps: [
                mv(c, 'tx', rowX(r) + 4, 4.6, 0.2),
                mv(c, 'hy', 2.06 + tier * TP + CH + 0.05, 5, 0.2),
                act(() => {
                  col[r]--;
                  colr = s.col[(c.bay * SR + r) * ST + tier] || PAL[0];
                  s.set(c.bay, r, tier, null);
                  c.held.material.color.copy(lin(colr));
                  c.held.visible = true;
                }),
                mv(c, 'hy', CTOP, 5, 0.2),
                mv(c, 'tx', bx(k), 4.6, 0.2),
                mv(c, 'hy', by(k), 5, 0.2),
                act(() => {
                  c.held.visible = false;
                  c.bm[k].material.color.copy(lin(colr));
                  c.bcol[k] = colr;
                  c.bm[k].visible = true;
                  c.buf[k] = 1;
                  c.moves++;
                  s.done = Math.min(s.plan, s.done + 1);
                }),
                mv(c, 'hy', CTOP, 5.5, 0.2),
              ],
            };
          } else {
            for (let j = 0; j < SR; j++) if (col[j] < col[r]) r = j;
            if (col[r] >= ST) {
              c.mode = 'dis';
              return;
            }
            let k = c.buf.lastIndexOf(1);
            if (k < 0) {
              c.buf = [1, 1, 1, 1];
              c.bm.forEach((m, q) => {
                c.bcol[q] = pick(PAL);
                m.material.color.copy(lin(c.bcol[q]));
                m.visible = true;
              });
              k = 3;
            }
            const tier = col[r];
            let colr = 0;
            c.status = 'Loading';
            c.seq = {
              i: 0,
              t: 0,
              steps: [
                mv(c, 'tx', bx(k), 4.6, 0.2),
                mv(c, 'hy', by(k), 5, 0.2),
                act(() => {
                  colr = c.bcol[k];
                  c.bm[k].visible = false;
                  c.buf[k] = 0;
                  c.held.material.color.copy(lin(colr));
                  c.held.visible = true;
                }),
                mv(c, 'hy', CTOP, 5, 0.2),
                mv(c, 'tx', rowX(r) + 4, 4.6, 0.2),
                mv(c, 'hy', 2.06 + tier * TP + CH + 0.05, 5, 0.2),
                act(() => {
                  c.held.visible = false;
                  if (s.state === 'berthed') {
                    s.set(c.bay, r, tier, colr);
                    col[r]++;
                  }
                  c.moves++;
                  s.done = Math.min(s.plan, s.done + 1);
                }),
                mv(c, 'hy', CTOP, 5.5, 0.2),
              ],
            };
          }
        }
      }
      if (c.seq && !(wx.hold && c.hy >= CTOP - 0.01) && !tickSeq(c.seq, dt))
        c.seq = null;
      c.tro.position.x = c.tx;
      const L = 9 - c.hy;
      c.spr.position.y = -L;
      c.cbl.scale.y = Math.max(0.01, L);
      c.cbl.position.y = -L / 2;
    }
    function updShipC(dt) {
      const s = shipC,
        g = s.grp;
      s.timer += dt;
      const busy = cranes.some((c) => c.ship === s && c.seq);
      if (s.state === 'berthed') {
        if (s.timer > 150 && !wx.hold) {
          s.state = 'wait';
        }
      } else if (s.state === 'wait') {
        if (!busy) {
          s.state = 'dep';
          s.timer = 0;
          s.tug.visible = true;
          s.moor.visible = false;
          alertPush('Vessel ' + s.name + ' departing berth S-1', s);
        }
      } else if (s.state === 'dep') {
        const t = s.timer;
        g.position.x = 4.5 + 10 * ease(clamp(t / 6, 0, 1));
        g.position.z = -Math.pow(Math.max(0, t - 5), 1.6) * 1.5;
        if (t > 40) {
          s.state = 'sea';
          s.timer = 0;
          g.visible = false;
        }
      } else if (s.state === 'sea') {
        if (s.timer > 14) {
          s.state = 'arr';
          s.timer = 0;
          g.visible = true;
          s.fill();
          s.done = ri(0, 60);
          s.plan = ri(1500, 2300);
          s.name = pick([
            'HUDSON MERIDIAN',
            'BAYONNE TRADER',
            'CAPE LIBERTY',
            'NEWARK PIONEER',
          ]);
          s.etd = 'Wed 19:40';
        }
      } else if (s.state === 'arr') {
        const t = s.timer,
          T1 = 38;
        g.position.z = 330 * Math.pow(1 - clamp(t / T1, 0, 1), 1.8);
        g.position.x = 4.5 + 10 * (1 - ease(clamp((t - T1) / 6, 0, 1)));
        if (t > T1 + 6) {
          s.state = 'berthed';
          s.timer = 0;
          s.tug.visible = false;
          s.moor.visible = true;
          g.position.set(4.5, 0, 0);
          alertPush('Vessel ' + s.name + ' all fast at berth S-1', s);
        }
      }
    }

    /* ---------- paths & trucks ---------- */
    function mkPath(pts) {
      const w = [];
      pts.forEach((p) => {
        const v = new T.Vector2(X(p[0]), Z(p[1]));
        if (!w.length || w[w.length - 1].distanceTo(v) > 0.05) w.push(v);
      });
      const o = [w[0]];
      for (let i = 1; i < w.length - 1; i++) {
        const a = w[i - 1],
          b = w[i],
          c = w[i + 1],
          r = Math.min(2.6, b.distanceTo(a) / 2.2, b.distanceTo(c) / 2.2),
          p1 = b.clone().add(a.clone().sub(b).setLength(r)),
          p2 = b.clone().add(c.clone().sub(b).setLength(r));
        for (let k = 0; k <= 6; k++) {
          const t = k / 6,
            u = 1 - t;
          o.push(
            new T.Vector2(
              u * u * p1.x + 2 * u * t * b.x + t * t * p2.x,
              u * u * p1.y + 2 * u * t * b.y + t * t * p2.y,
            ),
          );
        }
      }
      o.push(w[w.length - 1]);
      const cum = [0];
      for (let i = 1; i < o.length; i++)
        cum.push(cum[i - 1] + o[i].distanceTo(o[i - 1]));
      return { p: o, cum, len: cum[cum.length - 1] };
    }
    function nearS(path, px, py) {
      const q = new T.Vector2(X(px), Z(py));
      let best = 1e9,
        bs = 0;
      for (let i = 0; i < path.p.length - 1; i++) {
        const a = path.p[i],
          b = path.p[i + 1],
          L = path.cum[i + 1] - path.cum[i];
        if (L < 1e-6) continue;
        const t = clamp(
            ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (L * L),
            0,
            1,
          ),
          d = Math.hypot(a.x + (b.x - a.x) * t - q.x, a.y + (b.y - a.y) * t - q.y);
        if (d < best) {
          best = d;
          bs = path.cum[i] + L * t;
        }
      }
      return bs;
    }
    function route(b, bay) {
      const ly = PY(b.laneC || 0);
      let mid,
        dir = 1;
      const gj = ri(0, 5),
        o1 = (gj - 2.5) * 6.2,
        pk = (gj - 2.5) * 5.2,
        pin = [338 + 0.813 * pk, 690 + 0.582 * pk],
        go = (6.5 - ri(4, 11)) * 6,
        inn = [
          IN[0],
          IN[1],
          IN[2],
          [120, 815 + o1],
          [255, 806 + o1],
          pin,
          IN[6],
          IN[7],
        ],
        out = [OUT[0], [350, 512 + go], [235, 512 + go], OUT[3], OUT[4], OUT[5]];
      switch (b.zone) {
        case 'L2':
          mid = [
            [AW, ly],
            [A1, ly],
            [A1, YB],
            [A2, YB],
            [A2, YO],
            [A1, YO],
          ];
          break;
        case 'L3':
          mid = [
            [A1, YM],
            [A1, ly],
            [A2, ly],
            [A2, YO],
            [A1, YO],
          ];
          break;
        case 'L4':
          mid = [
            [A3, YM],
            [A3, ly],
            [A2, ly],
            [A2, YO],
            [A1, YO],
          ];
          dir = -1;
          break;
        case 'U3':
          mid = [
            [A2, YM],
            [A2, ly],
            [A1, ly],
            [A1, YO],
          ];
          dir = -1;
          break;
        case 'U4':
          mid = [
            [A3, YM],
            [A3, ly],
            [A2, ly],
            [A2, YT],
            [A1, YT],
            [A1, YO],
          ];
          dir = -1;
          break;
        default:
          mid = [
            [A2, YM],
            [A2, YT],
            [A1, YT],
            [A1, YO],
          ];
      }
      const path = mkPath(inn.concat(mid, out)),
        sp = b.zone === 'MT' ? [A1, 425] : [PX(bayA(b, bay) + 0.3 * dir), ly];
      return {
        path,
        stops: [
          [120, 815 + o1, 2.4, 'Gate in · lane ' + (gj + 1)],
          [pin[0], pin[1], 3.2, 'Unlocking pins'],
          [440, 625, 1.4, 'OCR scan'],
          [sp[0], sp[1], 0, 'Yard move'],
          [560, 505, 2.4, 'Roadability check'],
          [350, 512 + go, 3.4, 'Locking pins'],
          [235, 512 + go, 1.2, 'Customs RPM'],
        ].map((a, i) => ({
          s: nearS(path, a[0], a[1]),
          dwell: a[2],
          label: a[3],
          svc: i === 3,
        })),
      };
    }
    const tDark = mergeG([
        bx(2.5, 0.05, 0.36, -0.3, TB - 0.03, 0),
        bx(0.04, 0.14, 0.3, 0.4, 0.14, 0),
        bx(1.3, 0.07, 0.3, 1.25, 0.17, 0),
        bx(0.3, 0.03, 0.3, 0.85, 0.225, 0),
        bx(0.04, 0.5, 0.04, 1.16, 0.56, 0.2),
        bx(0.02, 0.2, 0.34, 1.905, 0.3, 0),
        bx(0.02, 0.15, 0.42, 1.61, 0.6, 0),
        bx(0.2, 0.14, 0.492, 1.46, 0.6, 0),
        bx(0.5, 0.02, 0.44, -1.3, 0.22, 0),
        cyl(0.1, 0.5, -1.33, 0.1, 0),
        cyl(0.1, 0.5, -1.08, 0.1, 0),
        cyl(0.1, 0.5, 0.74, 0.1, 0),
        cyl(0.1, 0.5, 0.99, 0.1, 0),
        cyl(0.1, 0.46, 1.66, 0.1, 0),
        cyl(0.07, 0.3, 1.2, 0.2, -0.2),
      ]),
      tCab = mergeG([
        bx(0.46, 0.42, 0.48, 1.37, 0.5, 0),
        bx(0.3, 0.24, 0.4, 1.75, 0.37, 0),
        bx(0.3, 0.1, 0.44, 1.33, 0.76, 0),
        bx(0.26, 0.04, 0.5, 1.66, 0.215, 0),
      ]),
      tHead = mergeBoxes([
        [0.02, 0.05, 0.08, 1.905, 0.3, 0.15],
        [0.02, 0.05, 0.08, 1.905, 0.3, -0.15],
      ]),
      tTail = mergeBoxes([
        [0.03, 0.06, 0.1, -1.56, 0.2, 0.17],
        [0.03, 0.06, 0.1, -1.56, 0.2, -0.17],
      ]);
    const CARR = [
        'Ironbound Drayage',
        'Kearny Port Lines',
        'Raritan Haulage',
        'Meadowlands Intermodal',
        'Bayline Cartage',
        'Tri-State Box Movers',
        'Passaic River Transport',
        'Liberty Chassis Co.',
      ],
      LINES = [
        'MSKU',
        'MAEU',
        'HASU',
        'MSCU',
        'CMAU',
        'HLXU',
        'ONEU',
        'EGHU',
        'TGHU',
        'OOLU',
      ];
    function cno(seed) {
      const r = rng(seed);
      const pre = LINES[Math.floor(r() * LINES.length)];
      let d = '';
      for (let i = 0; i < 6; i++) d += Math.floor(r() * 10);
      const s = pre + d;
      let sum = 0;
      for (let i = 0; i < 10; i++) {
        const c = s.charCodeAt(i);
        let v = c < 65 ? c - 48 : c - 55 + Math.floor((c - 56) / 10);
        sum += v * Math.pow(2, i);
      }
      return s + ((sum % 11) % 10);
    }
    const cNum = [];
    for (let i = 0; i < NI; i++) cNum.push(cno(i * 31 + 11));
    const bolOf = (id) =>
      bolO[id] || cNum[id].slice(0, 4) + (100000000 + ((id * 7919) % 900000000));
    const trucks = [];
    let tSeq = 100;
    for (let i = 0, TN = mob ? 12 : 20; i <= TN; i++) {
      const t = {
        kind: 'truck',
        i,
        vip: i === TN,
        active: false,
        dist: 42,
        r: 3,
        moving: true,
        v: 0,
        ang: 0,
        pi: 0,
        ccol: 0xc8452f,
        times: [],
      };
      t.grp = new T.Group();
      const cm = M(
        pick([
          0xf1f3f5, 0xf1f3f5, 0xb3261e, 0x1f4fa3, 0x1f6f43, 0xd98a12, 0x16181c,
          0x5a2d82, 0x7b8794,
        ]),
        { roughness: 0.4, metalness: 0.25 },
      );
      [
        [tDark, dark],
        [tCab, cm],
        [tHead, headMat],
        [tTail, tailMat],
      ].forEach((a) => {
        const m = new T.Mesh(a[0], a[1]);
        m.castShadow = true;
        t.grp.add(m);
      });
      t.cont = new T.Mesh(contGeo, CM());
      t.cont.position.set(-0.3, TB + CH / 2, 0);
      t.cont.castShadow = true;
      t.grp.add(t.cont);
      t.setLoad = (v) => {
        t.loaded = v;
        t.cont.visible = v;
        if (v) t.cont.material.color.copy(lin(t.ccol));
      };
      t.grp.visible = false;
      t.grp.userData.ent = t;
      scene.add(t.grp);
      pickables.push(t.grp);
      t.pos = (v) => v.copy(t.grp.position);
      t.rows = () => [
        ['Carrier', t.carrier],
        ['Plate', t.plate],
        ['Transaction', t.job],
        ['Container', t.cnum],
        [
          'Destination',
          t.block.name +
            (t.block.zone === 'MT'
              ? ''
              : ' · bay ' + String(t.bay + 1).padStart(2, '0')),
        ],
        ['Stage', stage(t)],
        ['Speed', Math.round(t.v * 3.3) + ' km/h'],
        ['In terminal', Math.round((simT - t.tIn) / 60) + ' min'],
      ];
      trucks.push(t);
    }
    const stage = (t) => {
      const s = t.stops[t.si];
      return !s
        ? 'Exiting to McLester St'
        : t.atStop
          ? s.label + (s.svc ? ' @ ' + t.block.name : '')
          : [
              'Approaching gate',
              'To pin station',
              'To OCR portal',
              'Driving to ' + t.block.name,
              'To roadability',
              'To gate out',
              'To customs',
            ][t.si];
    };
    const served = blocks.filter((b) => b.lane || b.zone === 'MT');
    function spawn(f) {
      const t = f
        ? trucks.find((t) => !t.active && t.vip) || trucks.find((t) => !t.active)
        : trucks.find((t) => !t.active && !t.vip);
      if (!t) return;
      if (!f && trucks.some((o) => o.active && o.s < 9)) return;
      let b;
      for (let k = 0; k < 8; k++) {
        b = pick(served);
        if (
          b.queue.length < 2 &&
          !trucks.some((o) => o.active && o.block === b && o.si <= 3)
        )
          break;
      }
      if (f) b = f.b;
      t.block = b;
      t.bay = b.zone === 'MT' ? b.bays - 1 : ri(1, b.bays - 2);
      const pickup = R() < (b.type === 'empty' ? 0.4 : 0.55);
      t.loadedIn = !pickup;
      t.target = null;
      if (f) {
        t.bay = f.bay;
        t.loadedIn = false;
        t.target = f.id;
      }
      t.job =
        b.type === 'reefer'
          ? pickup
            ? 'Reefer import pick-up'
            : 'Reefer export drop'
          : b.type === 'empty'
            ? pickup
              ? 'Empty pick-up'
              : 'Empty return'
            : pickup
              ? 'Import pick-up'
              : 'Export drop';
      t.ccol = colFor(b);
      t.cnum = cno(tSeq * 7919);
      t.name = 'TRK-' + ++tSeq;
      t.sub = t.job;
      t.carrier = pick(CARR);
      t.plate =
        'NJ·A' +
        String.fromCharCode(65 + ri(0, 25)) +
        ri(100, 999) +
        String.fromCharCode(65 + ri(0, 25));
      const r = route(b, t.bay);
      t.path = r.path;
      t.stops = r.stops;
      t.si = 0;
      t.s = 0;
      t.v = 4;
      t.pi = 0;
      t.wait = 0;
      t.req = t.released = t.atStop = false;
      t.times = [];
      t.tIn = simT;
      t.blocked = null;
      t.stuck = 0;
      t.flag = R() < 0.1;
      t.lane0 = t.stops[3].s - 30;
      t.lane1 = t.stops[3].s + 30;
      t.setLoad(t.loadedIn);
      t.active = true;
      t.grp.visible = true;
      const a = t.path.p[0],
        c = t.path.p[1];
      t.ang = Math.atan2(c.y - a.y, c.x - a.x);
      placeTruck(t);
      if (!ents.includes(t)) ents.push(t);
      lastTruck = t;
      return t;
    }
    function placeTruck(t) {
      const p = t.path;
      while (t.pi < p.cum.length - 2 && p.cum[t.pi + 1] < t.s) t.pi++;
      const a = p.p[t.pi],
        b = p.p[t.pi + 1],
        L = p.cum[t.pi + 1] - p.cum[t.pi],
        k = L > 0 ? clamp((t.s - p.cum[t.pi]) / L, 0, 1) : 0;
      t.grp.position.set(lerp(a.x, b.x, k), 0, lerp(a.y, b.y, k));
      if (L > 1e-4) t.tang = Math.atan2(b.y - a.y, b.x - a.x);
    }
    function nextStop(t) {
      t.times[t.si] = simT;
      if (t.si === 0) t.tIn = simT - 45;
      const st = t.stops[t.si];
      if (t.si === 2) stat.ocr++;
      t.si++;
      t.wait = 0;
      t.req = t.released = t.atStop = false;
    }
    function updTruck(t, dt) {
      const st = t.stops[t.si];
      let vmax = 6.6 * wx.spd;
      if (t.s > t.lane0 && t.s < t.lane1) vmax = Math.min(vmax, 4.2);
      if (!st || (t.si === 0 && st.s - t.s > 16)) vmax = 9.5 * wx.spd;
      else if (t.si < 3 && t.s < t.stops[2].s) vmax = Math.min(vmax, 5);
      let tg = vmax;
      if (st) {
        const d = st.s - t.s;
        if (d <= 0.06) {
          tg = 0;
          t.v = 0;
          t.atStop = true;
          if (st.svc) {
            if (!t.req) {
              t.req = true;
              if (t.block.zone === 'MT') {
                t.mt = 0;
              } else t.block.queue.push(t);
            }
            if (t.block.zone === 'MT') {
              t.mt += dt;
              if (t.mt > 2.6 && t.mt - dt <= 2.6) mtSwap(t);
              if (t.mt > 5) t.released = true;
            }
            if (t.released) nextStop(t);
          } else {
            t.wait += dt;
            let dw = st.dwell;
            if (t.si === 4 && t.flag) dw = 7;
            if (t.wait >= dw) {
              if (t.si === 4 && t.flag) {
                stat.flag++;
                alertPush(
                  t.name +
                    ' flagged at Roadability — light fault, cleared after re-check',
                  t,
                );
              }
              nextStop(t);
            }
          }
        } else {
          tg = Math.min(vmax, Math.sqrt(10 * d) + 0.25);
          t.atStop = false;
        }
      }
      if (t.blocked && !t.atStop) {
        tg = 0;
        t.stuck += dt;
        if (t.stuck > 14) {
          t.pass = 1.6;
          t.stuck = 0;
        }
      } else t.stuck = 0;
      if (t.pass > 0) {
        t.pass -= dt;
        if (!t.atStop) tg = Math.min(vmax, 2.5);
      }
      t.v = tg > t.v ? Math.min(tg, t.v + 4 * dt) : Math.max(tg, t.v - 15 * dt);
      t.s += t.v * dt;
      const s2 = t.stops[t.si];
      if (s2 && t.s > s2.s) t.s = s2.s;
      if (t.s >= t.path.len) {
        if (drv && drv.t === t) endDriver();
        t.active = false;
        t.grp.visible = false;
        stat.gate++;
        stat.turn.push((simT - t.tIn) / 60);
        if (stat.turn.length > 20) stat.turn.shift();
        if (sel === t) select(null);
        const k = ents.indexOf(t);
        if (k >= 0) ents.splice(k, 1);
        return;
      }
      placeTruck(t);
      let da = t.tang - t.ang;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      t.ang += da * (1 - Math.exp(-dt * 9));
      t.grp.rotation.y = -t.ang;
    }
    function mtSwap(t) {
      const b = t.block,
        bay = b.bays - 1;
      let row = 0;
      if (t.loadedIn) {
        for (let r = 0; r < b.rows; r++)
          if (b.stk[bay][r].length < b.stk[bay][row].length) row = r;
        const h = b.stk[bay][row].length;
        if (h < b.maxT && free.length) {
          const id = free.pop();
          placeInst(id, b, bay, row, h, t.ccol);
          b.stk[bay][row].push(id);
          used++;
        }
        t.setLoad(false);
      } else {
        for (let r = 0; r < b.rows; r++)
          if (b.stk[bay][r].length > b.stk[bay][row].length) row = r;
        if (b.stk[bay][row].length) {
          const id = b.stk[bay][row].pop();
          t.ccol = cCol[id];
          hideInst(id);
          used--;
        }
        t.setLoad(true);
      }
      stat.moves++;
    }
    function blocking() {
      const act = trucks.filter((t) => t.active);
      act.forEach((a) => {
        a.blocked = null;
        const dx = Math.cos(a.ang),
          dz = Math.sin(a.ang),
          gap = 4.7 + a.v * 0.45;
        for (const b of act) {
          if (b === a) continue;
          const bx = b.grp.position.x,
            bz = b.grp.position.z,
            ax = a.grp.position.x,
            az = a.grp.position.z;
          if (Math.abs(bx - ax) > 12 || Math.abs(bz - az) > 12) continue;
          for (let k = 0; k < 2; k++) {
            const ex = k ? Math.cos(b.ang) * Math.min(3, b.v * 0.6) : 0,
              ez = k ? Math.sin(b.ang) * Math.min(3, b.v * 0.6) : 0,
              rx = bx + ex - ax,
              rz = bz + ez - az,
              f = rx * dx + rz * dz,
              l = Math.abs(rx * dz - rz * dx);
            if (f > 0.4 && f < gap && l < (k ? 0.8 : 1.05)) {
              a.blocked = b;
              break;
            }
          }
          if (a.blocked) break;
        }
      });
      act.forEach((a) => {
        if (a.blocked && a.blocked.blocked === a && a.i < a.blocked.i) a.blocked = null;
        if (a.pass > 0) a.blocked = null;
      });
    }

    /* ---------- terminal tractors: quay <-> yard shuttle ---------- */
    const utrPath = mkPath(UTRP),
      utrs = [],
      UN = mob ? 5 : 9;
    const utrStops = {
      q: cranes
        .filter((c) => c.ship.berthG === berthE)
        .map((c) => ({ c, s: nearS(utrPath, 1448, PY(c.grp.position.z)) })),
      y: [
        [300, 'G607'],
        [505, 'G707'],
        [700, 'G807'],
        [862, 'G502'],
      ].map((a) => ({ n: a[1], s: nearS(utrPath, 1214, a[0]) })),
    };
    const utrCab = mergeG([
        bx(0.34, 0.4, 0.26, 1.3, 0.5, -0.1),
        bx(0.5, 0.16, 0.46, 1.45, 0.28, 0),
      ]),
      utrMat = M(0xf0b429, { roughness: 0.5 });
    for (let i = 0; i < UN; i++) {
      const u = {
        kind: 'utr',
        name: 'UTR-' + (21 + i),
        sub: 'Terminal tractor · quay shuttle',
        s: (utrPath.len * i) / UN,
        v: 0,
        pi: 0,
        loaded: i % 2 === 0,
        wait: 0,
        toQ: i % 2 === 1,
        dist: 42,
        r: 3,
        moving: true,
        ang: Math.PI / 2,
        ccol: pick(PAL),
      };
      u.grp = new T.Group();
      [
        [tDark, dark],
        [utrCab, utrMat],
        [tHead, headMat],
        [tTail, tailMat],
      ].forEach((a) => {
        const m = new T.Mesh(a[0], a[1]);
        m.castShadow = true;
        u.grp.add(m);
      });
      u.cont = new T.Mesh(contGeo, CM());
      u.cont.position.set(-0.3, TB + CH / 2, 0);
      u.cont.castShadow = true;
      u.cont.material.color.copy(lin(u.ccol));
      u.cont.visible = u.loaded;
      u.grp.add(u.cont);
      u.tgt = u.toQ ? pick(utrStops.q) : pick(utrStops.y);
      u.grp.userData.ent = u;
      scene.add(u.grp);
      pickables.push(u.grp);
      u.pos = (v) => v.copy(u.grp.position);
      u.rows = () => [
        [
          'Assignment',
          u.toQ
            ? 'To ' + u.tgt.c.name + ' · ' + u.tgt.c.ship.name
            : 'To stack ' + u.tgt.n,
        ],
        ['Load', u.loaded ? "40' container" : 'Empty chassis'],
        ['Status', u.wait > 0 ? 'Transfer in progress' : 'Driving'],
        ['Speed', Math.round(u.v * 3.3) + ' km/h'],
        ['Circuit', 'East quay ⇄ blocks G5 – G8'],
      ];
      ents.push(u);
      utrs.push(u);
    }
    function updUtr(u, dt) {
      const L = utrPath.len,
        p = utrPath;
      let d = (u.tgt.s - u.s + L) % L,
        tg = 5.6 * wx.spd;
      if (u.wait > 0) {
        u.wait -= dt;
        u.v = 0;
        if (u.wait <= 0) {
          u.loaded = !u.loaded;
          if (u.loaded) u.cont.material.color.copy(lin((u.ccol = pick(PAL))));
          u.cont.visible = u.loaded;
          u.toQ = !u.toQ;
          u.tgt = u.toQ ? pick(utrStops.q) : pick(utrStops.y);
        }
        return;
      }
      if (d < 0.08 || d > L - 0.3) {
        u.wait = u.toQ ? 3.2 : 2.6;
        u.v = 0;
        return;
      }
      tg = Math.min(tg, Math.sqrt(10 * d) + 0.25);
      for (const o of utrs) {
        if (o === u) continue;
        const da = (o.s - u.s + L) % L;
        if (da < 4.4 + u.v * 0.45) {
          tg = 0;
          break;
        }
      }
      u.v = tg > u.v ? Math.min(tg, u.v + 3.5 * dt) : Math.max(tg, u.v - 14 * dt);
      u.s = (u.s + u.v * dt) % L;
      if (p.cum[u.pi] > u.s) u.pi = 0;
      while (u.pi < p.cum.length - 2 && p.cum[u.pi + 1] < u.s) u.pi++;
      const a = p.p[u.pi],
        b = p.p[u.pi + 1],
        sl = p.cum[u.pi + 1] - p.cum[u.pi],
        k = sl > 0 ? clamp((u.s - p.cum[u.pi]) / sl, 0, 1) : 0;
      u.grp.position.set(lerp(a.x, b.x, k), 0, lerp(a.y, b.y, k));
      if (sl > 1e-4) {
        let da = Math.atan2(b.y - a.y, b.x - a.x) - u.ang;
        while (da > Math.PI) da -= 2 * Math.PI;
        while (da < -Math.PI) da += 2 * Math.PI;
        u.ang += da * (1 - Math.exp(-dt * 9));
        u.grp.rotation.y = -u.ang;
      }
    }

    /* ---------- stats, alerts, weather ---------- */
    const stat = {
      gate: ri(310, 360),
      moves: 0,
      ocr: ri(320, 370),
      flag: ri(3, 7),
      turn: [41, 47, 39, 52, 44],
    };
    const count = (b) =>
        b.stk.reduce((a, r) => a + r.reduce((x, s) => x + s.length, 0), 0),
      capOf = (b) => b.bays * b.rows * b.maxT;
    const alerts = [];
    let unseen = 0;
    function alertPush(msg, ent) {
      alerts.unshift({ t: fmt(simT), msg, ent });
      if (alerts.length > 14) alerts.pop();
      unseen++;
      renderAlerts();
    }
    function renderAlerts() {
      $('#alN').textContent = unseen || '';
      $('#alList').innerHTML =
        alerts
          .map(
            (a, i) =>
              '<div class="it" data-i="' +
              i +
              '"><small>' +
              a.t +
              '</small><br>' +
              a.msg +
              '</div>',
          )
          .join('') || '<div class="it">No alerts</div>';
    }
    const WX = {
      clear: {
        l: 'Clear · 9°C',
        top: 0x4f8fd4,
        cov: 0.6,
        sky: 0xcfe0ea,
        fog: [900, 2800],
        spd: 1,
        sun: 1,
      },
      rain: {
        l: 'Rain · 6°C',
        top: 0x76828d,
        cov: 0.2,
        sky: 0x93a2ae,
        fog: [220, 820],
        spd: 0.8,
        sun: 0.5,
        wet: 1,
        rain: 1,
      },
      fog: {
        l: 'Fog · 4°C',
        top: 0xc2c9ce,
        cov: 0.3,
        sky: 0xc6cdd2,
        fog: [30, 300],
        spd: 0.62,
        sun: 0.55,
      },
      snow: {
        l: 'Snow · -2°C',
        top: 0xcfd6db,
        cov: 0.22,
        sky: 0xdde4e8,
        fog: [110, 560],
        spd: 0.6,
        sun: 0.7,
        snow: 1,
      },
      wind: {
        l: 'Wind hold · gusts 48 kt',
        top: 0x7f9db8,
        cov: 0.44,
        sky: 0xb4c1ca,
        fog: [420, 1400],
        spd: 0.9,
        sun: 0.8,
        hold: 1,
      },
    };
    const wx = {
      k: 'clear',
      spd: 1,
      hold: false,
      cur: Object.assign({}, WX.clear, { f0: 900, f1: 2800, wet: 0, snow: 0 }),
    };
    function setWx(k) {
      wx.k = k;
      wx.hold = !!WX[k].hold;
      $('#wxL').textContent = WX[k].l;
      rainL.visible = !!WX[k].rain;
      snowPts.visible = !!WX[k].snow;
      if (k === 'wind')
        alertPush(
          'Wind hold: STS cranes stopped, gusts 48 kt. Yard and gate still working.',
          LM.find((e) => e.name === 'East Berth'),
        );
      else if (k !== 'clear')
        alertPush(
          'Weather change: ' +
            WX[k].l +
            ' — truck speed limit reduced to ' +
            Math.round(WX[k].spd * 25) +
            ' km/h',
        );
    }
    const NP = mob ? 900 : 2600,
      pb = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) {
      pb[i * 3] = (R() - 0.5) * 170;
      pb[i * 3 + 1] = R() * 70;
      pb[i * 3 + 2] = (R() - 0.5) * 170;
    }
    const rainG = new T.BufferGeometry();
    rainG.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 6), 3));
    const rainL = new T.LineSegments(
      rainG,
      new T.LineBasicMaterial({ color: 0xcfe3f2, transparent: true, opacity: 0.55 }),
    );
    rainL.frustumCulled = false;
    rainL.visible = false;
    scene.add(rainL);
    const snowG = new T.BufferGeometry();
    snowG.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3));
    const snowPts = new T.Points(
      snowG,
      new T.PointsMaterial({
        color: 0xffffff,
        size: 0.55,
        transparent: true,
        opacity: 0.9,
      }),
    );
    snowPts.frustumCulled = false;
    snowPts.visible = false;
    scene.add(snowPts);
    let flash = 0,
      flashT = 6;
    function updWeather(dt, t) {
      const W = WX[wx.k],
        c = wx.cur,
        k = 1 - Math.exp(-dt * 1.6);
      wx.spd = lerp(wx.spd, W.spd, k);
      c.f0 = lerp(c.f0, W.fog[0], k);
      c.f1 = lerp(c.f1, W.fog[1], k);
      c.wet = lerp(c.wet, W.wet || 0, k);
      c.snow = lerp(c.snow, W.snow || 0, k);
      c.sun = lerp(c.sun, W.sun, k);
      tc.setHex(W.sky).lerp(new T.Color(0x0a111c), night * 0.94);
      scene.background.lerp(tc, k * 2 > 1 ? 1 : k * 2);
      scene.fog.color.copy(scene.background).convertSRGBToLinear();
      skyU.hor.value.copy(scene.background);
      skyU.top.value.lerp(
        tc2.setHex(W.top).lerp(tc.setHex(0x04070d), night * 0.97),
        k * 2 > 1 ? 1 : k * 2,
      );
      skyU.cov.value = lerp(skyU.cov.value, W.cov, k);
      skyU.tm.value.set(t * 0.006, t * 0.002);
      skyU.star.value = night * (W.cov > 0.5 ? 1 : 0.15);
      skyU.sunC.value
        .setRGB(1, 0.95, 0.82)
        .multiplyScalar((1 - night) * (W.sun >= 1 ? 1 : W.sun > 0.75 ? 0.35 : 0));
      skyU.cloudC.value
        .setRGB(1, 1, 1)
        .lerp(scene.background, 0.3)
        .multiplyScalar(1 - night * 0.82);
      scene.fog.near = c.f0;
      scene.fog.far = c.f1 * (1 - night * 0.25);
      groundMat.roughness = 0.95 - c.wet * 0.6;
      groundMat.metalness = c.wet * 0.25;
      snowMat.opacity = c.snow * 0.62 * (1 - night * 0.75);
      if (rainL.visible) {
        const a = rainG.attributes.position.array;
        for (let i = 0; i < NP; i++) {
          let y = pb[i * 3 + 1] - dt * 85;
          if (y < 0) y += 70;
          pb[i * 3 + 1] = y;
          const x = cc.tx + pb[i * 3],
            z = cc.tz + pb[i * 3 + 2];
          a[i * 6] = x;
          a[i * 6 + 1] = y;
          a[i * 6 + 2] = z;
          a[i * 6 + 3] = x + 0.35;
          a[i * 6 + 4] = y + 1.7;
          a[i * 6 + 5] = z;
        }
        rainG.attributes.position.needsUpdate = true;
        flashT -= dt;
        if (flashT < 0) {
          flash = 1;
          flashT = 5 + R() * 10;
        }
      }
      if (snowPts.visible) {
        const a = snowG.attributes.position.array;
        for (let i = 0; i < NP; i++) {
          let y = pb[i * 3 + 1] - dt * 7;
          if (y < 0) y += 70;
          pb[i * 3 + 1] = y;
          a[i * 3] = cc.tx + pb[i * 3] + Math.sin(t + i) * 1.2;
          a[i * 3 + 1] = y;
          a[i * 3 + 2] = cc.tz + pb[i * 3 + 2] + Math.cos(t * 0.8 + i) * 1.2;
        }
        snowG.attributes.position.needsUpdate = true;
      }
      flash = Math.max(0, flash - dt * 3.5);
    }
    let night = 0,
      nightG = 0;
    const wDay = lin(0x2b4047),
      wNight = lin(0x0a1a22),
      hemiDay = lin(0xdbe9ff),
      tc2 = new T.Color();
    function updLight(dt) {
      night = lerp(night, nightG, 1 - Math.exp(-dt * 1.4));
      const s = wx.cur.sun;
      sun.intensity = lerp(1.6 * s, 0.14, night);
      sun.color.setHex(0xffe9cc).lerp(tc.setHex(0x6f93ff), night);
      hemi.intensity =
        lerp(0.46 * (0.85 + 0.15 * s) + (1 - s) * 0.25, 0.34, night) + flash * 1.6;
      hemi.color.copy(hemiDay).lerp(tc.setHex(0x5f7fd0).convertSRGBToLinear(), night);
      nightMats.forEach((m) => (m.emissiveIntensity = night * 1.5));
      geoMat.color.setRGB(1, 1, 1).lerp(tc2.setRGB(0.09, 0.12, 0.2), night * 0.9);
      water.material.color.copy(wDay).lerp(wNight, night * 0.9);
      glowMat.opacity = night * 0.5;
      renderer.toneMappingExposure = lerp(1, 1.3, night);
    }

    /* ---------- driver mode: find a container, route a truck to it ---------- */
    const RT = {
        L2: ['R1', 'R3'],
        L3: ['R1', 'R2', 'R4'],
        L4: ['R1', 'R2', 'R6'],
        U3: ['R1', 'R2', 'R5'],
        U4: ['R1', 'R2', 'R6'],
      },
      RX = {
        L2: ['R4', 'R7', 'R5', 'R9'],
        L3: ['R5', 'R9'],
        L4: ['R5', 'R9'],
        U3: ['R4', 'R9'],
        U4: ['R5', 'R8', 'R4', 'R9'],
      };
    const CY = lin(0x38e0ff),
      OR = lin(0xff8a2a),
      p2 = (n) => String(n).padStart(2, '0');
    let drv = null,
      dHold = false,
      dOpen = false;
    function ribbon(path, s0, s1, w) {
      const pos = [],
        P = path.p,
        C = path.cum;
      for (let i = 0; i < P.length - 1; i++) {
        if (C[i + 1] < s0 || C[i] > s1) continue;
        const a = P[i],
          b = P[i + 1],
          dx = b.x - a.x,
          dy = b.y - a.y,
          L = Math.hypot(dx, dy);
        if (L < 1e-5) continue;
        const nx = (-dy / L) * w,
          ny = (dx / L) * w;
        pos.push(
          a.x + nx,
          0.1,
          a.y + ny,
          a.x - nx,
          0.1,
          a.y - ny,
          b.x + nx,
          0.1,
          b.y + ny,
          a.x - nx,
          0.1,
          a.y - ny,
          b.x - nx,
          0.1,
          b.y - ny,
          b.x + nx,
          0.1,
          b.y + ny,
        );
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      return g;
    }
    const drvLine = new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({
        color: CY,
        transparent: true,
        opacity: 0.8,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    drvLine.visible = false;
    drvLine.frustumCulled = false;
    drvLine.renderOrder = 3;
    scene.add(drvLine);
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.45, 0.45, 12, 14, 1, true),
      new T.MeshBasicMaterial({
        color: CY,
        transparent: true,
        opacity: 0.28,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    beam.visible = false;
    scene.add(beam);
    function drvInfo(e) {
      const b = e.b,
        id = e.id,
        bay = cBay[id],
        sk = b.stk[bay][cRow[id]],
        over = sk.length - 1 - sk.indexOf(id),
        r = route(b, bay),
        sec =
          (r.stops[3].s - r.stops[0].s) / 5.5 + 7 + b.queue.length * 22 + over * 6 + 18;
      return { over, min: Math.max(1, Math.round(sec * 0.3)), rt: RT[b.zone] };
    }
    function startDriver(e) {
      if (drv) endDriver();
      const b = e.b,
        id = e.id,
        bay = cBay[id],
        t = spawn({ b, bay, id });
      if (!t) {
        alertPush('Driver mode: all demo trucks are busy — try again in a moment');
        return;
      }
      t.job = 'Import pick-up';
      t.sub = 'Driver mode · import pick-up';
      t.cnum = e.name;
      t.flag = false;
      let s0 = t.stops[0].s - 22;
      while (
        s0 > 8 &&
        trucks.some((o) => o !== t && o.active && o.si === 0 && Math.abs(o.s - s0) < 7)
      )
        s0 -= 7;
      t.s = s0;
      t.pi = 0;
      placeTruck(t);
      t.ang = t.tang;
      t.grp.rotation.y = -t.ang;
      drv = {
        e,
        id,
        t,
        b,
        bay,
        row: cRow[id],
        chase: true,
        loaded: false,
        rt: RT[b.zone],
        ex: RX[b.zone],
      };
      drvLine.geometry.dispose();
      drvLine.geometry = ribbon(t.path, t.s, t.stops[3].s, 0.3);
      drvLine.material.color.copy(CY);
      drvLine.visible = true;
      beam.visible = true;
      $('#drv').classList.add('on');
      document.body.classList.add('drvon');
      $('#drvCam').textContent = 'Driver view: on';
      select(t, true);
      drvPanel();
      alertPush('Driver mode: ' + t.name + ' sent to ' + e.name + ' in ' + b.name, t);
    }
    function drvLoaded(t) {
      if (!drv || drv.loaded) return;
      drv.loaded = true;
      beam.visible = false;
      selBox.visible = false;
      drvLine.geometry.dispose();
      drvLine.geometry = ribbon(t.path, t.stops[3].s, t.path.len, 0.3);
      drvLine.material.color.copy(OR);
      alertPush(
        drv.e.name + ' loaded on ' + t.name + ' — exit via ' + drv.ex.join(' → '),
        t,
      );
    }
    function endDriver() {
      drv = null;
      drvLine.visible = false;
      beam.visible = false;
      $('#drv').classList.remove('on');
      document.body.classList.remove('drvon');
    }
    function drvTick(wt) {
      if (!drv) return;
      drvLine.material.opacity = 0.6 + 0.25 * Math.sin(wt * 4);
      if (!drv.loaded) {
        const p = drv.e.p;
        selBox.visible = true;
        selBox.position.copy(p);
        selBox.rotation.y = 0;
        selBox.material.color.setHex(0xffffff);
        beam.position.set(p.x, 6, p.z);
        beam.material.opacity = 0.22 + 0.1 * Math.sin(wt * 5);
      }
    }
    function drvPanel() {
      if (!drv) return;
      const t = drv.t,
        b = drv.b,
        q = b.queue.indexOf(t);
      let eta = 'Loaded · heading out';
      if (!drv.loaded) {
        const rem =
          Math.max(0, t.stops[3].s - t.s) / 5.5 +
          [7, 4.6, 1.4, 0][Math.min(3, t.si)] +
          (q < 0 ? b.queue.length : q) * 22 +
          18;
        eta = '~' + Math.max(1, Math.round(rem * 0.3)) + ' min to loaded';
      }
      $('#drvT').innerHTML =
        '<b style="color:#38e0ff">DRIVER MODE</b> · ' +
        t.name +
        ' · <b>' +
        drv.e.name +
        '</b><br>Row ' +
        b.name +
        ' · Slot ' +
        p2(drv.bay + 1) +
        ' · stack ' +
        (drv.row + 1) +
        ' · machine ' +
        b.gantry.name +
        '<br><small>ROUTE</small>' +
        (drv.loaded
          ? drv.ex.join(' → ') + ' → Gate Out'
          : drv.rt.join(' → ') + ' → Lane ' + b.name) +
        '<br><small>NOW</small>' +
        stage(t) +
        ' · <b>' +
        eta +
        '</b>';
    }
    $('#drvCam').onclick = () => {
      if (!drv) return;
      drv.chase = !drv.chase;
      $('#drvCam').textContent = 'Driver view: ' + (drv.chase ? 'on' : 'off');
      if (!drv.chase) {
        follow = drv.t;
        cg.d = 60;
        cg.pol = 0.9;
      }
    };
    $('#drvEnd').onclick = endDriver;
    $('#detail').addEventListener('pointerdown', () => {
      dHold = true;
    });
    addEventListener('pointerup', () =>
      setTimeout(() => {
        dHold = false;
      }, 60),
    );

    /* ---------- camera ---------- */
    const cc = { tx: X(770), tz: Z(585), d: 400, az: 0.26, pol: 0.9 },
      cg = Object.assign({}, cc);
    let follow = null;
    const AREAS = [
      ['Overview', 770, 585, 400, 0.26, 0.9],
      ['Gate complex', 300, 640, 150, 0.5, 0.9],
      ['Container yard', 760, 770, 190, 0.2, 0.95],
      ['Reefers & empties', 900, 430, 150, 0.25, 0.9],
      ['East berth', 1400, 520, 250, 1.05, 1.0],
      ['South berth', 1300, 900, 170, -0.25, 1.0],
      ['M&R · chassis', 210, 320, 150, 0.6, 0.9],
    ];
    const zf = () => clamp(1.2 / (__W() / __H()), 1, 2.3);
    function flyTo(a) {
      follow = null;
      cg.tx = X(a[1]);
      cg.tz = Z(a[2]);
      cg.d = a[3] * zf();
      cg.az = a[4];
      cg.pol = a[5];
      $('#areaL').textContent = a[0];
    }
    function updCam(dt) {
      if (drv && drv.chase && drv.t.active) {
        const q = drv.t.grp.position;
        let a = Math.atan2(-Math.cos(drv.t.ang), -Math.sin(drv.t.ang));
        while (a - cc.az > Math.PI) a -= 2 * Math.PI;
        while (a - cc.az < -Math.PI) a += 2 * Math.PI;
        cg.tx = q.x;
        cg.tz = q.z;
        cg.az = a;
        cg.pol = 0.98;
        cg.d = 38;
        follow = null;
      } else if (follow) {
        const v = follow.pos(tv);
        cg.tx = v.x;
        cg.tz = v.z;
      }
      const k = 1 - Math.exp(-dt * 4.2);
      cc.tx = lerp(cc.tx, cg.tx, k);
      cc.tz = lerp(cc.tz, cg.tz, k);
      cc.d = lerp(cc.d, cg.d, k);
      cc.az = lerp(cc.az, cg.az, k);
      cc.pol = lerp(cc.pol, cg.pol, k);
      const sp = Math.sin(cc.pol);
      cam.position.set(
        cc.tx + cc.d * Math.sin(cc.az) * sp,
        cc.d * Math.cos(cc.pol),
        cc.tz + cc.d * Math.cos(cc.az) * sp,
      );
      cam.lookAt(cc.tx, 0, cc.tz);
    }
    const tv = new T.Vector3(),
      ptrs = new Map();
    let downAt = null,
      moved = 0,
      pinch = null;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        b: e.button,
        rot: e.button === 2 || e.ctrlKey || e.shiftKey,
      });
      if (ptrs.size === 1) {
        downAt = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button };
        moved = 0;
      }
      pinch = null;
      canvas.classList.add('drag');
      closeMenus();
      document
        .querySelectorAll('#views button.on')
        .forEach((x) => x.classList.remove('on'));
      if (drv && drv.chase) {
        drv.chase = false;
        follow = drv.t;
        $('#drvCam').textContent = 'Driver view: off';
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (ptrs.size === 1) {
        if (p.rot) {
          cg.az -= dx * 0.006;
          cg.pol = clamp(cg.pol - dy * 0.005, 0.2, 1.38);
        } else if (moved > 6) {
          follow = null;
          const k = (2 * cc.d * Math.tan((cam.fov * Math.PI) / 360)) / __H(),
            ca = Math.cos(cc.az),
            sa = Math.sin(cc.az),
            fy = (dy * k) / Math.max(0.25, Math.cos(cc.pol));
          cg.tx += -dx * k * ca - fy * sa;
          cg.tz += dx * k * sa - fy * ca;
          cg.tx = clamp(cg.tx, -190, 190);
          cg.tz = clamp(cg.tz, -130, 130);
        }
      } else if (ptrs.size === 2) {
        const a = [...ptrs.values()],
          d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y),
          an = Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x);
        if (pinch) {
          cg.d = clamp((cg.d * pinch.d) / d, 16, 950);
          let da = an - pinch.an;
          if (da > Math.PI) da -= 2 * Math.PI;
          if (da < -Math.PI) da += 2 * Math.PI;
          cg.az -= da;
        }
        pinch = { d, an };
      }
    });
    const up = (e) => {
      const p = ptrs.get(e.pointerId);
      ptrs.delete(e.pointerId);
      pinch = null;
      if (!ptrs.size) canvas.classList.remove('drag');
      if (
        p &&
        downAt &&
        downAt.b === 0 &&
        moved < 7 &&
        performance.now() - downAt.t < 450 &&
        e.type === 'pointerup'
      )
        pickAt(e.clientX - __R().left, e.clientY - __R().top);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        cg.d = clamp(cg.d * Math.exp(e.deltaY * 0.0011), 16, 950);
      },
      { passive: false },
    );

    /* ---------- selection ---------- */
    const ray = new T.Raycaster(),
      ring = new T.Mesh(
        new T.RingGeometry(0.86, 1, 56),
        new T.MeshBasicMaterial({
          color: lin(0xfc0b05),
          transparent: true,
          opacity: 0.9,
          side: T.DoubleSide,
          depthTest: false,
        }),
      );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 5;
    ring.visible = false;
    scene.add(ring);
    const selBox = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(CL + 0.08, CH + 0.08, CW + 0.08)),
      new T.LineBasicMaterial({ color: 0xffffff, depthTest: false }),
    );
    selBox.renderOrder = 6;
    selBox.visible = false;
    scene.add(selBox);
    const glow = new T.Mesh(
      new T.BoxGeometry(CL + 0.16, CH + 0.16, CW + 0.16),
      new T.MeshBasicMaterial({
        color: SCL[0],
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    glow.visible = false;
    glow.renderOrder = 4;
    scene.add(glow);
    function hlTick(wt) {
      const hp =
        drv && !drv.loaded
          ? drv.e
          : sel && sel.kind === 'cont' && cB[sel.id] === sel.b.idx
            ? sel
            : null;
      if (!hp) {
        glow.visible = false;
        if (!drv || drv.loaded) beam.visible = false;
        return;
      }
      const c = SCL[hp.st || 0];
      glow.visible = beam.visible = true;
      glow.position.copy(hp.p);
      glow.rotation.y = hp.vert ? Math.PI / 2 : 0;
      glow.material.color.copy(c);
      glow.material.opacity = 0.4 + 0.3 * Math.sin(wt * 6);
      beam.position.set(hp.p.x, 6, hp.p.z);
      beam.material.color.copy(c);
      beam.material.opacity = 0.24 + 0.1 * Math.sin(wt * 5);
    }
    let sel = null,
      lastTruck = null;
    function contEnt(id) {
      if (__realContEnt && __realCont.has(id)) return __realContEnt(id);
      const b = blocks[cB[id]],
        r = rng(id * 131 + 7),
        num = cNum[id],
        reef = b.type === 'reefer',
        mt = b.type === 'empty',
        p = slotPos(b, cBay[id], cRow[id], cTier[id], new T.Vector3()),
        set = reef ? pick2(r, [-18, -20, 2, 4, 0, 13]) : 0,
        dw = Math.floor(r() * 9),
        st = stOf(id);
      const e = {
        kind: 'cont',
        id,
        name: num,
        sub: reef
          ? "40' reefer high-cube · 45R1"
          : mt
            ? "40' high-cube · 45G1 · empty"
            : "40' high-cube · 45G1",
        dist: 38,
        r: 2.2,
        p,
        b,
        pos: (v) => v.copy(p),
        vert: b.vert,
      };
      e.rows = () => {
        const a = [
          ['Bill of lading', bolOf(id)],
          ['Row', b.name],
          ['Slot', p2(cBay[id] + 1)],
          ['Stack / tier', cRow[id] + 1 + ' / ' + (cTier[id] + 1)],
          ['Line', num.slice(0, 4)],
          ['Gross weight', mt ? '3.9 t (tare)' : (8 + r() * 22).toFixed(1) + ' t'],
          ['Category', mt ? 'Empty' : r() < 0.55 ? 'Import' : 'Export'],
          [
            'Status',
            st === 2
              ? 'Customs hold'
              : st === 1
                ? 'Fees due · payment required'
                : mt
                  ? 'Available'
                  : 'Released · ready for pick-up',
          ],
          ['Dwell', dw + ' day' + (dw === 1 ? '' : 's')],
        ];
        if (reef)
          a.push(
            ['Set point', set + ' °C'],
            [
              'Supply air',
              (set + ((simT / 60 + id) % 7) * 0.1 - 0.3).toFixed(1) + ' °C',
            ],
            ['Plug', 'Connected'],
          );
        return a;
      };
      e.st = st;
      e.pill = [
        ['Ready', ''],
        ['Fees due', 'w'],
        ['Hold', 'b'],
      ][st];
      return e;
    }
    const pick2 = (r, a) => a[Math.floor(r() * a.length)];
    function blockEnt(b) {
      if (b.ent) return b.ent;
      const e = {
        kind: 'block',
        name: b.name,
        sub:
          b.type === 'reefer'
            ? 'Reefer rack'
            : b.type === 'empty'
              ? 'Empty stack'
              : b.lane
                ? 'Yard block · RTG served'
                : 'Yard block',
        dist: b.vert ? 110 : 95,
        r: 9,
        b,
      };
      e.pos = (v) =>
        b.vert ? v.set(b.cc, 0, (b.a0 + b.a1) / 2) : v.set((b.a0 + b.a1) / 2, 0, b.cc);
      e.rows = () => [
        [
          'Type',
          b.type === 'dry'
            ? 'Dry / general'
            : b.type === 'reefer'
              ? 'Reefer (plugged)'
              : 'Empties',
        ],
        ['Containers', count(b) + ' / ' + capOf(b)],
        ['Utilisation', Math.round((count(b) / capOf(b)) * 100) + ' %'],
        ['Bays × rows × tiers', b.bays + ' × ' + b.rows + ' × ' + b.maxT],
        [
          'Equipment',
          b.gantry
            ? b.gantry.name + ' · ' + b.gantry.status
            : b.zone === 'MT'
              ? 'Reach stacker'
              : 'Straddle / top-pick',
        ],
        ['Trucks queued', b.queue.length],
      ];
      e.prog = () => count(b) / capOf(b);
      b.ent = e;
      return e;
    }
    function entOf(o) {
      while (o) {
        if (o.userData && o.userData.ent) return o.userData.ent;
        o = o.parent;
      }
      return null;
    }
    function pickAt(x, y) {
      ray.setFromCamera({ x: (x / __W()) * 2 - 1, y: -(y / __H()) * 2 + 1 }, cam);
      const hits = ray.intersectObjects(pickables, true);
      for (const h of hits) {
        if (h.object === yard) {
          if (h.instanceId != null && cB[h.instanceId] >= 0) {
            select(contEnt(h.instanceId));
            return;
          }
          continue;
        }
        const e = entOf(h.object);
        if (!e) continue;
        if (e.kind === 'pin') {
          select(e.pick());
          return;
        }
        // Real (live-mode) trucks are parked, not simulated: still clickable.
        if (e.kind === 'truck' && !e.active && !e.real) continue;
        if (e.kind === 'ship' && !e.grp.visible) continue;
        select(e);
        return;
      }
      select(null);
    }
    function select(e, noFly) {
      if (e !== sel) dOpen = false;
      sel = e;
      selBox.visible = false;
      if (!e) {
        ring.visible = false;
        follow = null;
        $('#detail').classList.remove('on');
        $('#tag').style.transform = 'translate(-9999px,0)';
        renderTable();
        if (__onSelect) __onSelect(null);
        return;
      }
      ring.visible = true;
      if (e.kind === 'cont') {
        selBox.visible = true;
        selBox.position.copy(e.p);
        selBox.rotation.y = e.vert ? Math.PI / 2 : 0;
        selBox.material.color.setHex(e.st ? SCH[e.st] : 0xffffff);
      }
      if (!noFly) {
        const v = e.pos(tv);
        cg.tx = v.x;
        cg.tz = v.z;
        cg.d = Math.min(cc.d, e.dist || 80);
        if (cc.d < e.dist * 0.5) cg.d = e.dist;
        follow = e.moving ? e : null;
      }
      if (e.kind === 'truck') lastTruck = e;
      if (__onSelect) __onSelect(e.realData ? e.realData.jobId : null);
      $('#tag').textContent = e.name;
      renderDetail();
      renderTable();
      renderTracker();
    }
    function renderDetail() {
      const e = sel,
        d = $('#detail');
      if (!e) {
        d.classList.remove('on');
        return;
      }
      let pill = e.pill || null;
      if (e.kind === 'truck')
        pill = [e.atStop ? 'Stopped' : 'Moving', e.atStop ? 'w' : ''];
      else if (e.kind === 'sts' || e.kind === 'rtg')
        pill = [e.status.split(' ')[0], /hold|Idle/.test(e.status) ? 'w' : ''];
      else if (e.kind === 'ship')
        pill = [
          e.state === 'berthed' ? 'Alongside' : 'Under way',
          e.state === 'berthed' ? '' : 'a',
        ];
      let h =
        '<button class="x" id="dx">×</button><h3>' +
        e.name +
        (pill ? ' <span class="pill ' + pill[1] + '">' + pill[0] + '</span>' : '') +
        '</h3><div class="sub">' +
        e.sub +
        '</div>';
      if (!dOpen) {
        h +=
          '<button class="btn" id="dMore" style="width:100%;justify-content:center">View details</button>';
        if (e.kind === 'cont' && !e.st && e.b.lane && cB[e.id] === e.b.idx)
          h +=
            '<button class="btn go" id="drvBtn" style="margin-top:6px">Send driver</button>';
        d.innerHTML = h;
        d.classList.add('on', 'mini');
        $('#dx').onclick = () => select(null);
        $('#dMore').onclick = () => {
          dOpen = true;
          renderDetail();
        };
        const b0 = $('#drvBtn');
        if (b0) b0.onclick = () => startDriver(e);
        return;
      }
      d.classList.remove('mini');
      e.rows().forEach((r) => {
        h +=
          '<div class="kv"><span>' +
          r[0] +
          '</span><span>' +
          (typeof r[1] === 'function' ? r[1]() : r[1]) +
          '</span></div>';
      });
      if (e.prog)
        h +=
          '<div class="pbar"><i style="width:' +
          Math.round(e.prog() * 100) +
          '%"></i></div><small>' +
          Math.round(e.prog() * 100) +
          ' % complete / full</small>';
      if (e.kind === 'cont')
        h +=
          '<div class="note">In block <a href="#" id="toBlk" style="color:var(--acc)">' +
          e.b.name +
          '</a> — click to open the block.</div>';
      if (e.kind === 'cont') {
        const b = e.b;
        if (cB[e.id] !== b.idx)
          h += '<div class="note">This container has left the stack.</div>';
        else if (e.st === 1)
          h +=
            '<div class="note" style="background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.4)">Fees due on this container — it cannot be picked up until they are paid.</div>';
        else if (e.st === 2)
          h +=
            '<div class="note" style="background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.4)">Customs hold — cannot be released to a driver.</div>';
        else if (b.lane) {
          const i = drvInfo(e);
          h +=
            '<div class="kv"><span>Machine</span><span>' +
            b.gantry.name +
            '</span></div><div class="kv"><span>Route from gate</span><span>' +
            i.rt.join(' → ') +
            ' → Lane ' +
            b.name +
            '</span></div><div class="kv"><span>Boxes on top</span><span>' +
            i.over +
            '</span></div><div class="kv"><span>Est. gate → loaded</span><span>~' +
            i.min +
            ' min</span></div><button class="btn go" id="drvBtn">Send driver to this container</button>';
        } else
          h +=
            '<div class="note">Driver routing in this demo covers the RTG blocks only.</div>';
      }
      if (e.note) h += '<div class="note">' + e.note + '</div>';
      h +=
        '<button class="btn" id="dLess" style="width:100%;justify-content:center;margin-top:10px">Hide details</button>';
      d.innerHTML = h;
      d.classList.add('on');
      $('#dLess').onclick = () => {
        dOpen = false;
        renderDetail();
      };
      $('#dx').onclick = () => select(null);
      const db = $('#drvBtn');
      if (db) db.onclick = () => startDriver(e);
      const tb = $('#toBlk');
      if (tb)
        tb.onclick = (ev) => {
          ev.preventDefault();
          select(blockEnt(e.b));
        };
    }

    /* ---------- dashboard ---------- */
    const fmt = (s) => {
      s = ((s % 86400) + 86400) % 86400;
      const h = Math.floor(s / 3600),
        m = Math.floor((s % 3600) / 60);
      return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    };
    const STEPS = [
      'Gate in',
      'Unlock pins',
      'OCR',
      'Yard move',
      'Roadability',
      'Gate out',
    ];
    function renderTracker() {
      const t = sel && sel.kind === 'truck' ? sel : lastTruck;
      if (!t || !t.active) {
        $('#trk').textContent = 'waiting for truck';
        $('#steps').innerHTML = STEPS.map(
          (s) => '<div class="st"><i></i>' + s + '<small>–</small></div>',
        ).join('');
        return;
      }
      $('#trk').textContent = t.name + ' · ' + t.job + ' → ' + t.block.name;
      const done = Math.min(6, t.si);
      $('#steps').innerHTML =
        '<div class="ln" style="width:' +
        (done ? Math.min(5, done - 1 + (t.atStop ? 0 : 0.5)) : 0) * 16.8 +
        '%"></div>' +
        STEPS.map(
          (s, i) =>
            '<div class="st ' +
            (i < done ? 'done' : i === done ? 'cur' : '') +
            '"><i></i>' +
            s +
            '<small>' +
            (t.times[i] != null ? fmt(t.times[i]) : i === done ? 'now' : '–') +
            '</small></div>',
        ).join('');
    }
    let tab = 'trucks';
    function renderTable() {
      let th, rows;
      const pill = (s, c) => '<span class="pill ' + (c || '') + '">' + s + '</span>',
        bar = (v) =>
          '<span class="mb"><i style="width:' +
          Math.round(v * 100) +
          '%"></i></span>' +
          Math.round(v * 100) +
          '%';
      if (tab === 'trucks') {
        th = [
          'Truck',
          'Carrier',
          'Transaction',
          'Container',
          'Dest.',
          'Stage',
          'In terminal',
        ];
        rows = trucks
          .filter((t) => t.active)
          .sort((a, b) => a.tIn - b.tIn)
          .map((t) => ({
            e: t,
            c: [
              t.name,
              t.carrier,
              t.job,
              t.cnum,
              t.block.name,
              pill(stage(t), t.atStop ? 'w' : ''),
              Math.round((simT - t.tIn) / 60) + ' min',
            ],
          }));
      } else if (tab === 'blocks') {
        th = ['Block', 'Type', 'Fill', 'Containers', 'Equipment', 'Status', 'Queue'];
        rows = blocks
          .filter((b) => b.lane || b.zone === 'MT')
          .map((b) => ({
            e: blockEnt(b),
            c: [
              b.name,
              b.type === 'dry' ? 'Dry' : b.type === 'reefer' ? 'Reefer' : 'Empty',
              bar(count(b) / capOf(b)),
              count(b) + ' / ' + capOf(b),
              b.gantry ? b.gantry.name : 'Reach stacker',
              b.gantry
                ? pill(
                    b.gantry.status === 'Idle' ? 'Idle' : 'Working',
                    b.gantry.status === 'Idle' ? 'w' : '',
                  )
                : pill('Ready'),
              b.queue.length,
            ],
          }));
      } else {
        th = ['Asset', 'Berth', 'Service / vessel', 'Status', 'Moves', 'Progress'];
        rows = ships
          .map((s) => ({
            e: s,
            c: [
              s.name,
              s.bname,
              s.svc,
              pill(
                s.state === 'berthed'
                  ? 'Alongside'
                  : s.state === 'sea'
                    ? 'At sea'
                    : 'Under way',
                s.state === 'berthed' ? '' : 'a',
              ),
              s.done + ' / ' + s.plan,
              bar(s.done / s.plan),
            ],
          }))
          .concat(
            cranes.map((c) => ({
              e: c,
              c: [
                c.name,
                c.ship.bname,
                c.ship.name,
                pill(c.status, /hold|Idle/.test(c.status) ? 'w' : ''),
                c.moves,
                c.rate + ' mph',
              ],
            })),
          );
      }
      $('#th').innerHTML =
        '<tr>' + th.map((h) => '<th>' + h + '</th>').join('') + '</tr>';
      tableRows = rows;
      $('#tb').innerHTML =
        rows
          .map(
            (r, i) =>
              '<tr data-i="' +
              i +
              '" class="' +
              (sel && r.e === sel ? 'sel' : '') +
              '">' +
              r.c.map((c) => '<td>' + c + '</td>').join('') +
              '</tr>',
          )
          .join('') || '<tr><td colspan="7">No active rows</td></tr>';
    }
    let tableRows = [];
    $('#tb').addEventListener('click', (e) => {
      const tr = e.target.closest('tr');
      if (tr && tableRows[tr.dataset.i]) {
        select(tableRows[tr.dataset.i].e);
        $('#tablep').classList.remove('open');
      }
    });
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (mob)
        $('#tablep').classList.toggle(
          'open',
          b ? true : !$('#tablep').classList.contains('open'),
        );
      if (!b) return;
      tab = b.dataset.t;
      document
        .querySelectorAll('.tab')
        .forEach((x) => x.classList.toggle('on', x === b));
      renderTable();
    });
    function renderKpi() {
      $('#k1').textContent = stat.gate;
      $('#k1d').textContent =
        '▲ ' + trucks.filter((t) => t.active).length + ' trucks in terminal';
      const a = stat.turn.reduce((x, y) => x + y, 0) / stat.turn.length;
      $('#k2').textContent = Math.round(a);
      $('#k2d').textContent =
        Math.round(a) <= 45 ? '▼ within 45 min target' : '▲ over 45 min target';
      $('#k2d').style.color = Math.round(a) <= 45 ? 'var(--ok)' : 'var(--warn)';
      const u = Math.round((used / cap) * 100);
      $('#k3').textContent = u;
      $('#k3b').style.width = u + '%';
    }
    // menus
    function closeMenus() {
      document.querySelectorAll('.menu.on').forEach((m) => m.classList.remove('on'));
    }
    document.querySelectorAll('[data-dd]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const m = b.parentNode.querySelector('.menu'),
          on = m.classList.contains('on');
        closeMenus();
        if (!on) m.classList.add('on');
        if (b.parentNode.id === 'alDD') {
          unseen = 0;
          renderAlerts();
        }
      }),
    );
    $('#areaDD .menu').innerHTML = AREAS.map(
      (a, i) => '<div class="it" data-i="' + i + '">' + a[0] + '</div>',
    ).join('');
    $('#areaDD .menu').addEventListener('click', (e) => {
      const it = e.target.closest('.it');
      if (it) {
        flyTo(AREAS[it.dataset.i]);
        closeMenus();
      }
    });
    $('#wxDD .menu').innerHTML = Object.keys(WX)
      .map((k) => '<div class="it" data-k="' + k + '">' + WX[k].l + '</div>')
      .join('');
    $('#wxDD .menu').addEventListener('click', (e) => {
      const it = e.target.closest('.it');
      if (it) {
        setWx(it.dataset.k);
        closeMenus();
      }
    });
    $('#alList').addEventListener('click', (e) => {
      const it = e.target.closest('.it');
      if (it && alerts[it.dataset.i] && alerts[it.dataset.i].ent) {
        const en = alerts[it.dataset.i].ent;
        if (en.kind !== 'truck' || en.active) select(en);
      }
      closeMenus();
    });
    $('#dn').addEventListener('click', () => {
      nightG = nightG ? 0 : 1;
      const s = $('#dn').children;
      s[0].classList.toggle('on', !nightG);
      s[1].classList.toggle('on', !!nightG);
    });
    $('#stv').addEventListener('click', () => {
      stV = !stV;
      $('#stv').classList.toggle('on', stV);
      $('#leg').classList.toggle('on', stV);
      for (let id = 0; id < NI; id++)
        if (cB[id] >= 0)
          yard.setColorAt(
            id,
            tc
              .setHex(stV ? stHex(id) : cCol[id])
              .convertSRGBToLinear()
              .multiplyScalar(jit(id)),
          );
      yard.instanceColor.needsUpdate = true;
    });
    function importCSV(text) {
      const L = text.split(/\r?\n/).filter((x) => x.trim());
      if (L.length < 2) return { ok: 0, bad: ['file is empty'] };
      const H = L[0].split(',').map((h) => h.trim().toLowerCase()),
        ci = H.indexOf('container'),
        bi = H.indexOf('row'),
        si = H.indexOf('slot'),
        ki = H.indexOf('stack'),
        ti = H.indexOf('tier'),
        sti = H.indexOf('status'),
        li = H.indexOf('bol');
      if (ci < 0 || bi < 0 || si < 0)
        return { ok: 0, bad: ['header must include container,row,slot'] };
      let ok = 0,
        first = null;
      const bad = [];
      for (let n = 1; n < L.length; n++) {
        const c = L[n].split(',').map((x) => x.trim()),
          num = (c[ci] || '').toUpperCase(),
          b = byName[(c[bi] || '').toUpperCase()],
          bay = parseInt(c[si]) - 1;
        if (!num || !b || !(bay >= 0 && bay < b.bays)) {
          bad.push('line ' + (n + 1));
          continue;
        }
        let row = ki >= 0 && c[ki] ? parseInt(c[ki]) - 1 : -1;
        if (!(row >= 0 && row < b.rows)) {
          row = 0;
          for (let r = 0; r < b.rows; r++)
            if (b.stk[bay][r].length > b.stk[bay][row].length) row = r;
        }
        const sk = b.stk[bay][row],
          tier = ti >= 0 && c[ti] ? parseInt(c[ti]) - 1 : sk.length - 1;
        let id;
        if (tier >= 0 && tier < sk.length) id = sk[tier];
        else if (sk.length < b.maxT && free.length) {
          id = free.pop();
          placeInst(id, b, bay, row, sk.length, colFor(b));
          sk.push(id);
          used++;
        } else if (sk.length) id = sk[sk.length - 1];
        else {
          bad.push('line ' + (n + 1));
          continue;
        }
        const sv = (sti >= 0 ? c[sti] || '' : '').toLowerCase();
        cNum[id] = num;
        stO[id] = /hold|red/.test(sv) ? 2 : /fee|due|owe|orange/.test(sv) ? 1 : 0;
        if (li >= 0 && c[li]) bolO[id] = c[li];
        else delete bolO[id];
        if (stV)
          yard.setColorAt(
            id,
            tc.setHex(stHex(id)).convertSRGBToLinear().multiplyScalar(jit(id)),
          );
        ok++;
        if (first == null) first = id;
      }
      if (yard.instanceColor) yard.instanceColor.needsUpdate = true;
      return { ok, bad, first };
    }
    function loadCSV(text) {
      const r = importCSV(text);
      $('#dataN').textContent = r.ok
        ? r.ok + ' imported record' + (r.ok === 1 ? '' : 's') + ' on top of demo data'
        : 'Demo data in use';
      alertPush(
        'Data import: ' +
          r.ok +
          ' container' +
          (r.ok === 1 ? '' : 's') +
          ' placed' +
          (r.bad.length
            ? ' · skipped ' +
              r.bad.slice(0, 6).join(', ') +
              (r.bad.length > 6 ? ' …' : '')
            : ''),
      );
      if (r.first != null) select(contEnt(r.first));
      return r;
    }
    const SAMPLE =
      'container,row,slot,stack,tier,status,bol\nTCLU5501234,G201,02,1,1,ready,HLCUNYC2611001\nMSKU7781120,G201,02,1,2,fees due,MAEU240998113\nCMAU3310457,G305,07,3,1,customs hold,CMDUSHZ7751220\nHLXU8820019,G305,07,3,2,ready,HLCUHAM2611774\nOOLU6612903,G403,11,2,1,ready,OOLU2719930041\nONEU4409981,G325,05,4,1,fees due,ONEYTYOE1188200\nEGHU9120045,G427,09,6,1,ready,EGLV143600771234\nTGHU6654410,G207,15,5,1,customs hold,ZIMUNYC8800117\n';
    $('#dataDD .menu').addEventListener('click', (e) => {
      const it = e.target.closest('.it');
      if (!it || !it.dataset.a) return;
      closeMenus();
      if (it.dataset.a === 'imp') $('#csvF').click();
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([SAMPLE], { type: 'text/csv' }));
        a.download = 'yardview-sample-containers.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    });
    $('#csvF').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = () => loadCSV(String(fr.result));
      fr.readAsText(f);
      e.target.value = '';
    });
    $('#views').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset.v;
      if (v === 'in' || v === 'out') {
        cg.d = clamp(cg.d * (v === 'in' ? 0.7 : 1.43), 16, 950);
        return;
      }
      const pt = __W() < __H(),
        o = AREAS[0],
        D = o[3] * zf();
      if (drv && drv.chase) {
        drv.chase = false;
        $('#drvCam').textContent = 'Driver view: off';
      }
      follow = null;
      cg.tx = X(o[1]);
      cg.tz = Z(o[2]);
      if (v === 'top') {
        cg.az = pt ? -Math.PI / 2 : 0;
        cg.pol = 0.03;
        cg.d = D * (pt ? 0.82 : 0.9);
      } else if (v === 'iso') {
        cg.az = o[4];
        cg.pol = o[5];
        cg.d = D;
      } else if (v === 'gate') {
        cg.az = -1.32;
        cg.pol = 1.08;
        cg.d = D * (pt ? 1 : 0.8);
      } else if (v === 'quay') {
        cg.az = 1.5;
        cg.pol = 1.08;
        cg.d = D * (pt ? 1 : 0.8);
      } else {
        cg.az = o[4];
        cg.pol = 1.36;
        cg.d = D * 0.55;
      }
      let a = cg.az;
      while (a - cc.az > Math.PI) a -= 2 * Math.PI;
      while (a - cc.az < -Math.PI) a += 2 * Math.PI;
      cg.az = a;
      document
        .querySelectorAll('#views button')
        .forEach((x) => x.classList.toggle('on', x === b));
      $('#areaL').textContent = 'Overview';
    });
    let speed = 1;
    $('#spd').addEventListener('click', () => {
      speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
      $('#spd').textContent = speed + '×';
    });
    // search
    function searchList(q) {
      q = q.trim().toLowerCase();
      if (!q) return [];
      const out = [];
      const add = (e, hint) => {
        if (out.length < 9) out.push([e, hint]);
      };
      trucks.forEach((t) => {
        if (
          t.active &&
          (t.name + ' ' + t.cnum + ' ' + t.plate + ' ' + t.carrier)
            .toLowerCase()
            .includes(q)
        )
          add(t, t.cnum);
      });
      blocks.forEach((b) => {
        if (b.name.toLowerCase().includes(q)) add(blockEnt(b), 'block');
      });
      if (q.length >= 3) {
        const Q = q.toUpperCase();
        for (let id = 0; id < NI && out.length < 9; id++)
          if (
            cB[id] >= 0 &&
            (cNum[id].includes(Q) || bolOf(id).toUpperCase().includes(Q))
          )
            add(contEnt(id), blocks[cB[id]].name);
      }
      gantries.concat(cranes, ships, utrs, LM).forEach((e) => {
        if (e.name.toLowerCase().includes(q))
          add(e, e.kind === 'lm' ? 'facility' : e.kind);
      });
      return out;
    }
    let qr = [];
    $('#q').addEventListener('input', () => {
      qr = searchList($('#q').value);
      const m = $('#qres');
      m.innerHTML =
        qr
          .map(
            (r, i) =>
              '<div class="it" data-i="' +
              i +
              '">' +
              r[0].name +
              '<small>' +
              r[1] +
              '</small></div>',
          )
          .join('') || '<div class="it">No match</div>';
      m.classList.toggle('on', !!$('#q').value.trim());
    });
    $('#qres').addEventListener('click', (e) => {
      const it = e.target.closest('.it');
      if (it && qr[it.dataset.i]) {
        select(qr[it.dataset.i][0]);
        $('#q').value = '';
        closeMenus();
      }
    });
    $('#q').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && qr[0]) {
        select(qr[0][0]);
        $('#q').value = '';
        closeMenus();
        $('#q').blur();
      }
    });
    // landmark labels
    const lbl = $('#labels');
    LM.forEach((e) => {
      const d = document.createElement('div');
      d.className =
        'lm' +
        (/^Entrance/.test(e.name) ? ' gin' : /^Exit/.test(e.name) ? ' gout' : '');
      e.hl = /^(Entrance|Exit)/.test(e.name);
      d.textContent = e.name;
      d.onclick = () => select(e);
      lbl.appendChild(d);
      e.el = d;
    });
    function proj(v, h, el, dy) {
      tv.copy(v);
      tv.y = h;
      tv.project(cam);
      if (tv.z > 1 || Math.abs(tv.x) > 1.1 || Math.abs(tv.y) > 1.1) {
        el.style.transform = 'translate(-9999px,0)';
        return;
      }
      el.style.transform =
        'translate(' +
        ((tv.x * 0.5 + 0.5) * __W()).toFixed(1) +
        'px,' +
        ((-tv.y * 0.5 + 0.5) * __H() + (dy || 0)).toFixed(1) +
        'px) translate(-50%,-100%)';
    }
    const tv2 = new T.Vector3();
    function updLabels() {
      const show = (cc.d < 400 && !mob) || cc.d < 260;
      LM.forEach((e) => {
        if ((!show && !e.hl) || e === sel) {
          e.el.style.transform = 'translate(-9999px,0)';
          return;
        }
        proj(e.p, e.h, e.el);
      });
      if (sel) {
        const v = sel.pos(tv2);
        proj(
          v,
          sel.kind === 'sts'
            ? 15
            : sel.kind === 'ship'
              ? 10
              : sel.kind === 'lm'
                ? sel.h
                : sel.kind === 'rtg'
                  ? 4.6
                  : sel.kind === 'block'
                    ? 4
                    : sel.kind === 'cont'
                      ? v.y + 1
                      : 2.2,
          $('#tag'),
          -8,
        );
      }
    }

    /* ---------- main loop ---------- */
    let simT = (() => {
      try {
        const p = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'America/New_York',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
          .format(new Date())
          .split(':');
        return (+p[0] % 24) * 3600 + p[1] * 60 + +p[2];
      } catch (e) {
        return 14 * 3600 + 26 * 60;
      }
    })();
    try {
      $('#date').textContent =
        new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }).format(new Date()) + ' · EST';
    } catch (e) {}
    function resize() {
      renderer.setSize(__W(), __H(), false);
      cam.aspect = __W() / __H();
      cam.setViewOffset(__W(), __H(), 0, mob ? 50 : 100, __W(), __H());
      cam.updateProjectionMatrix();
    }
    addEventListener('resize', resize);
    resize();
    cc.d = cg.d = 400 * zf();
    if (mob && __W() < __H()) {
      AREAS[0] = ['Overview', 770, 540, 300, -1.32, 0.85];
      cc.az = cg.az = -1.32;
      cc.pol = cg.pol = 0.85;
      cc.tx = cg.tx = X(770);
      cc.tz = cg.tz = Z(540);
      cc.d = cg.d = 300 * zf();
    }
    // Website: open zoomed in on the terminal. The camera starts at the overview and glides in
    // (updCam eases cc towards cg), so the visitor sees where the terminal sits, then its yard.
    cg.d = cc.d * 0.5;
    {
      const tp = $('#top'),
        fit = () =>
          document.documentElement.style.setProperty(
            '--tb',
            tp.offsetTop + tp.offsetHeight + 6 + 'px',
          );
      fit();
      addEventListener('resize', fit);
      setTimeout(fit, 400);
      if (__RO) new __RO(fit).observe(tp);
      $('#mBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        closeMenus();
        tp.classList.toggle('open');
      });
    }
    if (mob) {
      $('#badge').textContent = 'Unofficial simulation · demo data';
      const hn = $('#hint');
      hn.textContent = 'Drag to move · pinch to zoom · twist to rotate · tap anything';
      setTimeout(() => {
        hn.style.opacity = 0;
      }, 6000);
      canvas.addEventListener('pointerdown', () => {
        hn.style.opacity = 0;
        $('#top').classList.remove('open');
        $('#tablep').classList.remove('open');
      });
    }
    let fN = 0,
      fAcc = 0,
      qLvl = 0;
    function quality(rdt) {
      if (qLvl > 1 || document.hidden) return;
      fN++;
      fAcc += rdt;
      if (fN < 90) return;
      const avg = fAcc / fN;
      fN = 0;
      fAcc = 0;
      if (avg < 0.03) return;
      qLvl++;
      if (qLvl === 1) {
        renderer.setPixelRatio(1);
        resize();
        if (sun.shadow.map) {
          sun.shadow.map.dispose();
          sun.shadow.map = null;
        }
        sun.shadow.mapSize.set(2048, 2048);
      } else {
        renderer.shadowMap.enabled = false;
        sun.castShadow = false;
        scene.traverse((o) => {
          if (o.material) o.material.needsUpdate = true;
        });
      }
    }
    let last = performance.now(),
      tAcc = 0,
      spawnT = 0,
      uiT = 0,
      slowT = 0,
      reefT = 35,
      wt = 0;
    simT -= 2520;
    for (let i = 0; i < 2800; i++) simStep(0.05);
    unseen = 0;
    alerts.length = 0;
    function simStep(dt) {
      simT += dt * 18;
      spawnT -= dt;
      if (spawnT <= 0) {
        if (!__live) spawn();
        spawnT = 3.2 + R() * 3.2;
      }
      blocking();
      for (const t of trucks) if (t.active) updTruck(t, dt);
      for (const g of gantries) updGantry(g, dt);
      for (const c of cranes) updCrane(c, dt);
      for (const u of utrs) updUtr(u, dt);
      updShipC(dt);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      const last0 = last,
        rdt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dt = rdt * speed;
      wt += rdt;
      quality((now - last0) / 1000);
      simStep(dt);
      reefT -= dt;
      if (reefT < 0) {
        reefT = 55 + R() * 50;
        const rb = pick(blocks.filter((b) => b.type === 'reefer'));
        alertPush(
          'Reefer alarm in ' +
            rb.name +
            ': supply air +2.4 °C over set point — technician dispatched',
          blockEnt(rb),
        );
      }
      // water
      for (let i = 0; i < wpos.count; i++) {
        const x = wbase[i * 3],
          y = wbase[i * 3 + 1];
        wpos.array[i * 3 + 2] =
          Math.sin(x * 0.11 + wt * 1.3) * 0.1 +
          Math.cos(y * 0.15 + wt * 1.1) * 0.09 +
          Math.sin((x + y) * 0.31 + wt * 2.1) * 0.045;
      }
      wpos.needsUpdate = true;
      slowT -= rdt;
      if (slowT < 0) {
        slowT = 0.12;
        water.geometry.computeVertexNormals();
      }
      updWeather(rdt, wt);
      updLight(rdt);
      updCam(rdt);
      sky.position.copy(cam.position);
      updHw(rdt * speed);
      if (sel) {
        const v = sel.pos(tv);
        const s = (sel.r || 3) * (1 + 0.12 * Math.sin(wt * 5));
        ring.position.set(v.x, 0.12, v.z);
        ring.scale.set(s, s, 1);
        ring.material.opacity = 0.65 + 0.3 * Math.sin(wt * 5);
      }
      drvTick(wt);
      hlTick(wt);
      renderer.render(scene, cam);
      updLabels();
      uiT -= rdt;
      if (uiT < 0) {
        uiT = 0.5;
        $('#clk').textContent =
          fmt(simT) + ':' + String(Math.floor(simT % 60)).padStart(2, '0');
        renderKpi();
        renderTracker();
        drvPanel();
        if (sel) renderDetailLive();
        tAcc++;
        if (tAcc % 2 === 0) renderTable();
      }
    }
    function renderDetailLive() {
      if (dHold) return;
      const d = $('#detail');
      const sc = d.scrollTop;
      renderDetail();
      d.scrollTop = sc;
    }
    renderAlerts();
    alertPush(
      'Shift start: 3 vessels planned, ' +
        gantries.length +
        ' RTGs and ' +
        cranes.length +
        ' STS cranes in service',
    );
    renderTable();
    renderTracker();
    renderKpi();
    __ctx.yard = {
      loadCSV,
      SAMPLE,
      drvState: () => drv && { loaded: drv.loaded, si: drv.t.si, active: drv.t.active },
      drvTest: () => {
        for (let id = 0; id < NI; id++) {
          const b = blocks[cB[id]];
          if (
            cB[id] >= 0 &&
            b.lane &&
            b.type === 'dry' &&
            cTier[id] === 0 &&
            b.stk[cBay[id]][cRow[id]].length > 2
          ) {
            const e = contEnt(id);
            if (!e.st) {
              select(e);
              return e.name;
            }
          }
        }
      },
      utrs,
      ff: (s) => {
        for (let i = 0; i < s * 20; i++) simStep(0.05);
      },
      trucks,
      blocks,
      cranes,
      ships,
      select,
      setWx,
      flyTo,
      AREAS,
      cg,
      gantries,
      stat,
      blockEnt,
      night: (v) => {
        nightG = v;
      },
    };

    {
      const L = $('#layers');
      L.querySelector('.cur').addEventListener('click', (e) => {
        e.stopPropagation();
        L.classList.toggle('open');
      });
      L.querySelectorAll('[data-l]').forEach((b) =>
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          setLayer(b.dataset.l);
          L.classList.remove('open');
        }),
      );
      document.addEventListener('pointerdown', (e) => {
        if (!L.contains(e.target)) L.classList.remove('open');
      });
      const sch = document.createElement('canvas');
      sch.width = sch.height = 112;
      const sg = sch.getContext('2d');
      sg.drawImage(
        gc,
        gc.width * 0.55,
        gc.height * 0.25,
        gc.width * 0.4,
        gc.width * 0.4,
        0,
        0,
        112,
        112,
      );
      L.style.setProperty('--th-sch', 'url(' + sch.toDataURL('image/jpeg', 0.7) + ')');
      const place = () => {
        let top = __H();
        ['#tracker', '#tablep', '#drv'].forEach((s) => {
          const el = $(s);
          if (!el) return;
          const r0 = el.getBoundingClientRect(),
            rr = __R(),
            r = {
              width: r0.width,
              height: r0.height,
              left: r0.left - rr.left,
              top: r0.top - rr.top,
            };
          if (
            r.width &&
            r.height &&
            getComputedStyle(el).display !== 'none' &&
            r.left < 100 &&
            r.top < top &&
            r.top > __H() * 0.35
          )
            top = r.top;
        });
        L.style.bottom = __H() - top + 10 + 'px';
      };
      addEventListener('resize', place);
      setTimeout(place, 50);
      setInterval(place, 1500);
      __ctx.yard.setLayer = setLayer;
      let k = 'sat';
      try {
        k = localStorage.getItem('apmLayer') || 'sat';
      } catch (e) {}
      setLayer(k);
    }
    requestAnimationFrame(frame);

    /* ---------- live mode: real trucks from Draygo data ---------- */
    if (__live) {
      const realTrucks = new Map();
      const hash = (str) => {
        let h = 0;
        for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
        return Math.abs(h);
      };
      const park = (t, r, queueIndex) => {
        // Inside: parked at a yard block (stable per job). Inbound: queued before the gate.
        const b = served[hash(r.jobId) % served.length];
        if (t.block !== b || !t.path) {
          t.block = b;
          t.bay =
            b.zone === 'MT'
              ? b.bays - 1
              : 1 + (hash(r.jobId + ':bay') % Math.max(1, b.bays - 2));
          const rt = route(b, t.bay);
          t.path = rt.path;
          t.stops = rt.stops;
        }
        if (r.stage === 'in_terminal') {
          t.si = 3;
          t.s = t.stops[3].s;
          t.atStop = true;
        } else {
          t.si = 0;
          t.s = Math.max(0, t.stops[0].s - 12 - queueIndex * 9);
          t.atStop = false;
        }
        t.pi = 0;
        placeTruck(t);
        t.ang = t.tang || 0;
        t.grp.rotation.y = -t.ang;
      };
      __ctx.yard.setRealTrucks = (list) => {
        const keep = new Set();
        let queue = 0;
        for (const r of list) {
          if (r.stage === 'departed') continue;
          let t = realTrucks.get(r.jobId);
          if (!t) {
            t = trucks.find((o) => !o.active && !o.real);
            if (!t) break;
            t.real = true;
            realTrucks.set(r.jobId, t);
          }
          keep.add(r.jobId);
          park(t, r, r.stage === 'inbound' ? queue++ : 0);
          t.active = false;
          t.moving = false;
          t.v = 0;
          t.grp.visible = true;
          t.name = r.label;
          t.job = r.job;
          t.sub = r.job + (r.container ? ' · ' + r.container : '');
          t.cnum = r.container || '—';
          t.carrier = r.driver || '—';
          t.ccol = r.stage === 'in_terminal' ? 0x22c55e : 0xfc0b05;
          t.setLoad(!!r.loaded);
          t.realData = r;
          t.rows = () => r.rows;
          if (!ents.includes(t)) ents.push(t);
          if (sel === t) renderDetail();
        }
        for (const [id, t] of realTrucks) {
          if (keep.has(id)) continue;
          if (sel === t) select(null);
          t.grp.visible = false;
          t.real = false;
          t.realData = null;
          realTrucks.delete(id);
          const k = ents.indexOf(t);
          if (k >= 0) ents.splice(k, 1);
        }
      };
      /* Your containers in the yard: the demo stacks are cleared once, then every update
         re-places the given containers (stable spot per job; approximate, the terminal's own
         slot is not known). */
      let demoCleared = false;
      // A coloured locator pin over each of your containers (real 40' boxes are tiny in a yard).
      const pins = new T.Group();
      scene.add(pins);
      pickables.push(pins);
      const pinHead = new T.SphereGeometry(2.1, 16, 12);
      const pinStem = new T.CylinderGeometry(0.28, 0.28, 7, 8);
      const pinMats = new Map();
      const pinMat = (hex) => {
        if (!pinMats.has(hex))
          pinMats.set(hex, new T.MeshBasicMaterial({ color: hex }));
        return pinMats.get(hex);
      };
      const yardBlocks = blocks.filter(
        (b) => b.type !== 'empty' && b.type !== 'reefer',
      );
      const stackOf = (id) => {
        const b = blocks[cB[id]];
        return b ? b.stk[cBay[id]][cRow[id]] : null;
      };
      __realContEnt = (id) => {
        const c = __realCont.get(id);
        const b = blocks[cB[id]];
        const p = slotPos(b, cBay[id], cRow[id], cTier[id], new T.Vector3());
        return {
          kind: 'cont',
          id,
          name: c.containerNumber,
          sub: c.sub,
          dist: 38,
          r: 2.2,
          p,
          b,
          pos: (v) => v.copy(p),
          vert: b.vert,
          rows: () => c.rows,
          st: c.st,
          pill: c.pill,
          realData: { jobId: c.jobId },
        };
      };
      __ctx.yard.setRealContainers = (list) => {
        if (!demoCleared) {
          demoCleared = true;
          blocks.forEach((b) =>
            b.stk.forEach((row) =>
              row.forEach((sk) => {
                sk.forEach((id) => hideInst(id));
                sk.length = 0;
              }),
            ),
          );
          used = 0;
        }
        // Keep a selected container selected across refreshes (re-selected below, no fly).
        const keepJob =
          sel && sel.kind === 'cont' && sel.realData ? sel.realData.jobId : null;
        const keepOpen = dOpen;
        if (sel && sel.kind === 'cont') select(null);
        for (const id of __realCont.keys()) {
          const sk = stackOf(id);
          if (sk) {
            const k = sk.indexOf(id);
            if (k >= 0) sk.splice(k, 1);
          }
          hideInst(id);
        }
        __realCont.clear();
        pins.clear();
        used = 0;
        if (!yardBlocks.length) return;
        const sorted = [...list].sort((a, b) => (a.jobId < b.jobId ? -1 : 1));
        for (const c of sorted) {
          if (!free.length) break;
          const b = yardBlocks[hash(c.jobId) % yardBlocks.length];
          const bay = hash(c.jobId + ':bay') % b.bays;
          let row = hash(c.jobId + ':row') % b.rows;
          for (let k = 0; k < b.rows && b.stk[bay][row].length >= b.maxT; k++)
            row = (row + 1) % b.rows;
          const sk = b.stk[bay][row];
          if (sk.length >= b.maxT) continue;
          const id = free.pop();
          placeInst(id, b, bay, row, sk.length, c.color);
          sk.push(id);
          cNum[id] = c.containerNumber;
          __realCont.set(id, c);
          used++;
          const at = slotPos(b, bay, row, sk.length - 1, new T.Vector3());
          const mat = pinMat(c.color);
          const stem = new T.Mesh(pinStem, mat);
          stem.position.set(at.x, at.y + 5, at.z);
          const head = new T.Mesh(pinHead, mat);
          head.position.set(at.x, at.y + 9.5, at.z);
          // Clicking a pin selects its container.
          head.userData.ent = { kind: 'pin', pick: () => contEnt(id) };
          pins.add(stem, head);
        }
        if (keepJob) {
          for (const [id, c] of __realCont) {
            if (c.jobId !== keepJob) continue;
            select(contEnt(id), true);
            dOpen = keepOpen;
            renderDetail();
            break;
          }
        }
      };
      // Search result: fly to and select one of your containers (by its job); false if not in yard.
      __ctx.yard.selectContainer = (jobId) => {
        for (const [id, c] of __realCont) {
          if (c.jobId !== jobId) continue;
          const e = contEnt(id);
          select(e);
          dOpen = true;
          renderDetail();
          return true;
        }
        return false;
      };
      __ctx.yard.selectTruck = (jobId) => {
        // A clicked container already selects its job: keep the container selected.
        if (jobId && sel && sel.realData && sel.realData.jobId === jobId) return;
        const t = jobId ? realTrucks.get(jobId) : null;
        if (t && sel !== t) select(t);
        else if (!t && sel && sel.real) select(null);
      };
    }
  })();

  return {
    yard: __ctx.yard,
    destroy() {
      __stopped = true;
      window.cancelAnimationFrame(__raf);
      __timers.forEach((id) => window.clearTimeout(id));
      __intervals.forEach((id) => window.clearInterval(id));
      __observers.forEach((o) => o.disconnect());
      __off.forEach((off) => off());
      const r = __ctx.renderer;
      if (r) {
        r.dispose();
        r.forceContextLoss();
      }
    },
  };
}
