'use client';

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/dashboard/components/ui/input';
import type { InputProps } from '@/dashboard/components/ui/input';
import {
  enableGooglePacContainers,
  loadGoogleMapsPlaces,
  type GoogleAddressComponent,
  type GoogleAutocomplete,
  type GooglePlaceResult,
} from '@/dashboard/lib/google-maps';
import type { ExtractedLocationData } from '@/dashboard/lib/google-maps';

export interface GoogleAddressAutocompleteProps extends Omit<
  InputProps,
  'value' | 'onChange' | 'defaultValue'
> {
  value: string;
  onChange: (value: string) => void;
  onLocationSelect?: (data: ExtractedLocationData) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Google could not be loaded (no key, blocked, quota): the caller switches to another search. */
  onUnavailable?: () => void;
}

function findAddressComponent(
  components: GoogleAddressComponent[] | undefined,
  type: string,
): GoogleAddressComponent | undefined {
  return components?.find((component) => component.types.includes(type));
}

function parsePlace(place: GooglePlaceResult): ExtractedLocationData | null {
  const components = place.address_components ?? [];
  const countryPart = findAddressComponent(components, 'country');
  const statePart = findAddressComponent(components, 'administrative_area_level_1');
  const country = countryPart?.long_name ?? '';
  const state = statePart?.long_name ?? '';
  const city =
    findAddressComponent(components, 'locality')?.long_name ??
    findAddressComponent(components, 'administrative_area_level_2')?.long_name ??
    '';
  const zipcode = findAddressComponent(components, 'postal_code')?.long_name ?? '';
  const latitude = place.geometry?.location?.lat();
  const longitude = place.geometry?.location?.lng();

  if (!place.formatted_address || latitude == null || longitude == null) {
    return null;
  }

  return {
    address: place.formatted_address,
    city,
    state,
    country,
    stateCode: statePart?.short_name ?? '',
    countryCode: countryPart?.short_name ?? '',
    zipcode,
    latitude,
    longitude,
  };
}

export function GoogleAddressAutocomplete({
  value,
  onChange,
  onLocationSelect,
  placeholder = 'Enter address',
  disabled = false,
  onUnavailable,
  ...props
}: GoogleAddressAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<GoogleAutocomplete | null>(null);
  const onChangeRef = useRef(onChange);
  const onLocationSelectRef = useRef(onLocationSelect);
  const onUnavailableRef = useRef(onUnavailable);
  const [error, setError] = useState<string>('');

  // Update refs whenever callbacks change
  useEffect(() => {
    onChangeRef.current = onChange;
    onLocationSelectRef.current = onLocationSelect;
    onUnavailableRef.current = onUnavailable;
  });

  // Update input value when prop changes
  useEffect(() => {
    if (inputRef.current && inputRef.current.value !== value) {
      inputRef.current.value = value;
    }
  }, [value]);

  // Fix modal dropdown styling (similar to Auxilio)
  useEffect(() => {
    const restorePointerEvents = window.setTimeout(() => {
      document.body.style.pointerEvents = '';
    }, 0);

    const observer = new MutationObserver((mutations) => {
      const pacAdded = mutations.some((mutation) =>
        [...mutation.addedNodes].some(
          (node) =>
            node instanceof HTMLElement &&
            (node.classList.contains('pac-container') ||
              node.querySelector('.pac-container')),
        ),
      );

      if (pacAdded) {
        enableGooglePacContainers();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(restorePointerEvents);
      observer.disconnect();
    };
  }, []);

  // Load and initialize Google Places Autocomplete
  useEffect(() => {
    let cancelled = false;
    let cleanupListener: (() => void) | undefined;

    loadGoogleMapsPlaces()
      .then((maps) => {
        if (cancelled || !inputRef.current || autocompleteRef.current) return;

        const autocomplete = new maps.places.Autocomplete(inputRef.current, {
          fields: ['address_components', 'formatted_address', 'geometry'],
          componentRestrictions: { country: 'us' },
        });

        autocompleteRef.current = autocomplete;

        const listener = autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();

          const parsed = parsePlace(place);
          if (!parsed) {
            return;
          }

          // Update input value
          if (inputRef.current) {
            inputRef.current.value = parsed.address;
          }

          // Call onChange callback
          onChangeRef.current(parsed.address);

          // Call onLocationSelect callback
          onLocationSelectRef.current?.(parsed);
        });

        cleanupListener = () => listener.remove();
      })
      .catch((error) => {
        if (!cancelled) {
          const errorMessage =
            error instanceof Error
              ? error.message
              : 'Failed to load address autocomplete. Please refresh the page.';
          setError(errorMessage);
          onUnavailableRef.current?.();
          console.error('[AddressAutocomplete] Failed to load:', error);
        }
      });

    return () => {
      cancelled = true;
      cleanupListener?.();
      autocompleteRef.current = null;
    };
  }, []);

  const handleFocus = () => {
    enableGooglePacContainers();
  };

  const handleInput = () => {
    enableGooglePacContainers();
  };

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        placeholder={placeholder}
        onChange={(event) => onChangeRef.current(event.target.value)}
        onFocus={handleFocus}
        onInput={handleInput}
        disabled={disabled || !!error}
        autoComplete="off"
        {...props}
      />
      {error && (
        <div className="mt-1 text-sm font-medium text-[var(--danger)]">{error}</div>
      )}
    </div>
  );
}
