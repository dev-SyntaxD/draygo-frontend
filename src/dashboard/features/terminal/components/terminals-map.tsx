'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  MAPBOX_DEFAULT_CENTER,
  MAPBOX_TOKEN,
  makeMapboxPin,
  mapboxStyleConfig,
  mapboxStyleUrl,
  useIsDarkMode,
} from '@/dashboard/lib/mapbox';

export interface MapTerminal {
  id: string;
  name: string;
  code: string;
  latitude: number;
  longitude: number;
}

const PIN = '#fc0b05';
const PIN_SELECTED = '#0ea5e9';

/**
 * Every terminal that has coordinates as a pin. Fits to the listed terminals whenever the list
 * changes (a search), and flies to the selected one.
 */
export default function TerminalsMap({
  terminals,
  selectedId,
  onSelect,
}: {
  terminals: MapTerminal[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const fittedKeyRef = useRef<string | null>(null);
  const focusedRef = useRef<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const styleUrl = mapboxStyleUrl(useIsDarkMode());

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current || mapRef.current) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: styleUrl,
      config: mapboxStyleConfig(styleUrl),
      center: MAPBOX_DEFAULT_CENTER,
      zoom: 3,
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new mapboxgl.FullscreenControl(), 'top-right');
    map.on('load', () => setIsLoaded(true));
    mapRef.current = map;
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(containerRef.current);
    return () => {
      resize.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setIsLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pins.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    for (const t of terminals) {
      const selected = t.id === selectedId;
      const el = makeMapboxPin(selected ? PIN_SELECTED : PIN, t.name, selected ? 22 : 16);
      el.addEventListener('click', () => onSelect(t.id));
      markersRef.current.push(
        new mapboxgl.Marker({ element: el })
          .setLngLat([t.longitude, t.latitude])
          .setPopup(
            new mapboxgl.Popup({ offset: 14, closeButton: false }).setText(
              `${t.name} (${t.code})`,
            ),
          )
          .addTo(map),
      );
    }
  }, [terminals, selectedId, isLoaded, onSelect]);

  // Fit to the listed terminals when the list changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || terminals.length === 0) return;
    const key = terminals.map((t) => t.id).join(',');
    if (fittedKeyRef.current === key) return;
    fittedKeyRef.current = key;
    const bounds = new mapboxgl.LngLatBounds();
    for (const t of terminals) bounds.extend([t.longitude, t.latitude]);
    map.fitBounds(bounds, { padding: 60, maxZoom: 9, duration: 600 });
  }, [terminals, isLoaded]);

  // Selected terminal: fly to it once per selection.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || !selectedId || focusedRef.current === selectedId) return;
    const t = terminals.find((x) => x.id === selectedId);
    if (!t) return;
    focusedRef.current = selectedId;
    map.flyTo({ center: [t.longitude, t.latitude], zoom: 12, duration: 900 });
  }, [selectedId, terminals, isLoaded]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl bg-[var(--muted)] p-6 text-center text-sm text-[var(--muted-foreground)]">
        Set NEXT_PUBLIC_MAPBOX_TOKEN to show the terminal map.
      </div>
    );
  }
  return <div ref={containerRef} className="h-full w-full overflow-hidden rounded-xl" />;
}
