'use client';

// Google Places autocomplete (as in the dashboard) with the Draygo API address search as a
// fallback when Google is not available on this site (no key, or it fails to load).
import { useState } from 'react';
import { GoogleAddressAutocomplete } from './google-address-autocomplete';
import type { GoogleAddressAutocompleteProps } from './google-address-autocomplete';
import { ApiAddressAutocomplete } from './address-autocomplete';

export type AddressAutocompleteProps = GoogleAddressAutocompleteProps;

export function AddressAutocomplete({ onUnavailable, ...props }: AddressAutocompleteProps) {
  const [googleFailed, setGoogleFailed] = useState(!process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY);
  if (googleFailed) return <ApiAddressAutocomplete {...props} />;
  return (
    <GoogleAddressAutocomplete
      {...props}
      onUnavailable={() => {
        setGoogleFailed(true);
        onUnavailable?.();
      }}
    />
  );
}
