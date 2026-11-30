'use client';

import type { Map as MapboxMap } from 'mapbox-gl';

/** Public Mapbox token (pk.*). Empty when not configured; callers show a fallback. */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

export const MAPBOX_DEFAULT_CENTER: [number, number] = [-98.5795, 39.8283]; // continental US

/**
 * Dark theme = the Draygo mobile app's map: Mapbox Standard with the "night" light preset
 * (navy water, slate land, coloured shields, globe with stars when zoomed out).
 */
export const MAPBOX_DARK_STYLE = 'mapbox://styles/mapbox/standard';
export const MAPBOX_LIGHT_STYLE = 'mapbox://styles/mapbox/streets-v12';

export function mapboxStyleUrl(isDark: boolean): string {
  return isDark ? MAPBOX_DARK_STYLE : MAPBOX_LIGHT_STYLE;
}

/** Style config for a style URL: the night preset for Standard, nothing otherwise. */
export function mapboxStyleConfig(
  styleUrl: string,
): { basemap: { lightPreset: 'night' } } | undefined {
  return styleUrl === MAPBOX_DARK_STYLE
    ? { basemap: { lightPreset: 'night' } }
    : undefined;
}

/** Switches a live map to `styleUrl`, keeping the night preset on the dark style. */
export function setMapboxStyle(map: MapboxMap, styleUrl: string): void {
  const config = mapboxStyleConfig(styleUrl);
  // diff:false: Standard (imports/config) and classic styles cannot be diffed into each other.
  map.setStyle(styleUrl, { diff: false, ...(config ? { config } : {}) } as Parameters<
    MapboxMap['setStyle']
  >[1]);
}

/** Route / geofence colours: the mobile app's red on the dark map, Draygo navy on light. */
export function mapboxRouteColors(isDark: boolean) {
  return isDark
    ? {
        forward: '#f2222b',
        return: '#ff8a8f',
        geofence: '#f2222b',
        geofenceDashed: true,
      }
    : {
        forward: '#00113f',
        return: '#dc143c',
        geofence: '#16a34a',
        geofenceDashed: false,
      };
}

/** The website shows the calculator in the dashboard's dark theme, so maps use the dark style. */
export function useIsDarkMode(): boolean {
  return true;
}

/** A round map pin as a DOM element (Mapbox custom markers). */
export function makeMapboxPin(color: string, label: string, size = 18): HTMLDivElement {
  const el = document.createElement('div');
  el.setAttribute('aria-label', label);
  el.setAttribute('role', 'img');
  el.style.cssText = `width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:pointer;`;
  return el;
}
