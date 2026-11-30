'use client';

type GoogleLatLng = {
  lat: () => number;
  lng: () => number;
};

export type GoogleAddressComponent = {
  long_name: string;
  short_name: string;
  types: string[];
};

export type GooglePlaceResult = {
  formatted_address?: string;
  address_components?: GoogleAddressComponent[];
  geometry?: {
    location?: GoogleLatLng;
  };
};

type GoogleMapsListener = {
  remove: () => void;
};

export type GoogleAutocomplete = {
  addListener: (eventName: 'place_changed', handler: () => void) => GoogleMapsListener;
  getPlace: () => GooglePlaceResult;
};

type GoogleMapsNamespace = {
  places: {
    Autocomplete: new (
      input: HTMLInputElement,
      options?: {
        fields?: string[];
        componentRestrictions?: { country: string | string[] };
      },
    ) => GoogleAutocomplete;
  };
};

// Read window.google through a local type instead of augmenting the global Window:
// a global `Window.google` property shadows the `google` namespace from @types/google.maps
// under TypeScript 7.
function getWindowMaps(): GoogleMapsNamespace | undefined {
  return (window as Window & { google?: { maps?: GoogleMapsNamespace } }).google?.maps;
}

let mapsPromise: Promise<GoogleMapsNamespace> | null = null;

export function loadGoogleMapsPlaces(): Promise<GoogleMapsNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only be loaded in the browser.'));
  }

  const existingMaps = getWindowMaps();
  if (existingMaps?.places?.Autocomplete) {
    return Promise.resolve(existingMaps);
  }

  if (mapsPromise) return mapsPromise;

  mapsPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      reject(
        new Error('Missing NEXT_PUBLIC_GOOGLE_PLACES_API_KEY. Add it to .env.local.'),
      );
      return;
    }

    const scriptId = 'google-maps-places-api';
    const existingScript = document.getElementById(
      scriptId,
    ) as HTMLScriptElement | null;

    const handleLoad = () => {
      // Add a small delay for async loading to complete
      let checkCount = 0;
      const checkMaps = setInterval(() => {
        const maps = getWindowMaps();
        if (maps?.places?.Autocomplete) {
          clearInterval(checkMaps);
          resolve(maps);
        }
        checkCount++;
        if (checkCount > 50) {
          clearInterval(checkMaps);
          reject(new Error('Google Maps Places API initialization timeout.'));
        }
      }, 100);
    };

    if (existingScript) {
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Maps script.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: apiKey,
      libraries: 'places',
      loading: 'async',
    });

    script.id = scriptId;
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.defer = true;
    script.onload = handleLoad;
    script.onerror = () => reject(new Error('Failed to load Google Maps script.'));
    document.head.appendChild(script);
  }).catch((error) => {
    console.error('[GoogleMapsLoader] Error:', error);
    mapsPromise = null;
    throw error;
  });

  return mapsPromise;
}

export function enableGooglePacContainers(): void {
  document.body.style.pointerEvents = '';

  const containers = document.querySelectorAll<HTMLElement>('.pac-container');
  containers.forEach((container) => {
    container.removeAttribute('inert');
    container.removeAttribute('aria-hidden');
    container.style.pointerEvents = 'auto';
    container.style.zIndex = '10000';

    container.querySelectorAll<HTMLElement>('.pac-item').forEach((item) => {
      item.style.pointerEvents = 'auto';
    });
  });
}
