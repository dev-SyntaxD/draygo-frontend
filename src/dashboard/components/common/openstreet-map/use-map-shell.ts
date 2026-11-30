'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap, TileLayer } from 'leaflet';

type OsmMapBaseType = 'map' | 'satellite';

const OSM_POSITRON_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=cb1_29vb_1_56870de4623fffdc263c8bac';
const OSM_POSITRON_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const OSM_SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const OSM_SATELLITE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community';

const OSM_DEFAULT_CENTER = { lat: 40.2989, lng: -74.584 };

type UseOsmLeafletShellOptions = {
  defaultCenter?: { lat: number; lng: number };
  defaultZoom?: number;
};

export function useMapShell(options: UseOsmLeafletShellOptions = {}) {
  const defaultCenter = options.defaultCenter ?? OSM_DEFAULT_CENTER;
  const defaultZoom = options.defaultZoom ?? 11;

  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const baseLayersRef = useRef<{ map: TileLayer; satellite: TileLayer } | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapType, setMapType] = useState<OsmMapBaseType>('map');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const setBaseMapType = useCallback((next: OsmMapBaseType) => {
    const map = mapRef.current;
    const layers = baseLayersRef.current;
    if (!map || !layers) return;

    if (next === 'satellite') {
      map.removeLayer(layers.map);
      layers.satellite.addTo(map);
    } else {
      map.removeLayer(layers.satellite);
      layers.map.addTo(map);
    }

    setMapType(next);
    window.setTimeout(() => map.invalidateSize(), 0);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;

    void (async () => {
      try {
        if (!document.fullscreenElement) {
          await shell.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    function onFullscreenChange() {
      const active = document.fullscreenElement === shellRef.current;
      setIsFullscreen(active);
      window.setTimeout(() => mapRef.current?.invalidateSize(), 150);
    }

    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const shellEl = shellRef.current;

    async function init() {
      try {
        const L = await import('leaflet');
        await import('leaflet/dist/leaflet.css');

        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: [defaultCenter.lat, defaultCenter.lng],
          zoom: defaultZoom,
          scrollWheelZoom: true,
          zoomControl: true,
        });

        const mapLayer = L.tileLayer(OSM_POSITRON_TILE_URL, {
          attribution: OSM_POSITRON_ATTRIBUTION,
          subdomains: 'abcd',
          maxZoom: 20,
        });

        const satelliteLayer = L.tileLayer(OSM_SATELLITE_TILE_URL, {
          attribution: OSM_SATELLITE_ATTRIBUTION,
          maxZoom: 19,
        });

        mapLayer.addTo(map);
        baseLayersRef.current = { map: mapLayer, satellite: satelliteLayer };
        mapRef.current = map;
        setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Map failed to load');
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
      if (document.fullscreenElement === shellEl) {
        try {
          void document.exitFullscreen().catch(() => {
            /* ignore */
          });
        } catch {
          /* ignore */
        }
      }
      mapRef.current?.remove();
      mapRef.current = null;
      baseLayersRef.current = null;
    };
  }, [defaultCenter.lat, defaultCenter.lng, defaultZoom]);

  return {
    shellRef,
    containerRef,
    mapRef,
    status,
    errorMessage,
    mapType,
    isFullscreen,
    setBaseMapType,
    toggleFullscreen,
  };
}
