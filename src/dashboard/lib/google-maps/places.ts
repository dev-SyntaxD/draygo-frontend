export interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface PlacesResult {
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  address_components: AddressComponent[];
  name?: string;
}

export interface ExtractedLocationData {
  address: string;
  zipcode: string;
  city: string;
  state: string;
  country: string;
  /** Short codes, e.g. "CA" and "US" (set by AddressAutocomplete). */
  stateCode?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
}

export function extractLocationData(place: PlacesResult): ExtractedLocationData {
  const addressComponents = place.address_components || [];

  const getComponentByType = (type: string, useLongName = true): string => {
    const component = addressComponents.find((c) => c.types.includes(type));
    return useLongName ? component?.long_name || '' : component?.short_name || '';
  };

  // Extract postal code
  const zipcode = getComponentByType('postal_code', true);

  // Extract city - try locality first, then administrative_area_level_2
  const city =
    getComponentByType('locality', true) ||
    getComponentByType('administrative_area_level_2', true);

  // Extract state - use long_name (e.g., "California") for matching, but we'll also have short_name available
  const state = getComponentByType('administrative_area_level_1', true);

  // Extract state code (short name like "CA")
  const _stateCode = getComponentByType('administrative_area_level_1', false);

  // Extract country - use long_name for display
  const country = getComponentByType('country', true);

  return {
    address: place.formatted_address,
    zipcode,
    city,
    state,
    country,
    latitude: place.geometry.location.lat,
    longitude: place.geometry.location.lng,
  };
}
