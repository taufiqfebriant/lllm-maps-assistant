const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const GOOGLE_PLACES_API_URL = 'https://maps.googleapis.com/maps/api/place';

const MAX_QUERY_LENGTH = 200;
const MAX_LOCATION_LENGTH = 100;

function validateInput(query: string, location: string): string | null {
  const trimmedQuery = query.trim();
  const trimmedLocation = location.trim();

  if (!trimmedQuery || !trimmedLocation) {
    return 'Query and location are required.';
  }

  if (trimmedQuery.length > MAX_QUERY_LENGTH) {
    return `Query too long. Maximum ${MAX_QUERY_LENGTH} characters.`;
  }

  if (trimmedLocation.length > MAX_LOCATION_LENGTH) {
    return `Location too long. Maximum ${MAX_LOCATION_LENGTH} characters.`;
  }

  return null;
}

export interface PlaceResult {
  name: string;
  lat: number;
  lng: number;
  mapsUrl: string;
  address?: string;
  rating?: number;
}

export interface MapsResult {
  success: true;
  data: PlaceResult[];
}

export interface MapsError {
  success: false;
  error: string;
  code: number;
}

export type MapsResponse = MapsResult | MapsError;

interface GooglePlaceItem {
  name: string;
  formatted_address?: string;
  rating?: number;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

interface GooglePlacesResponse {
  results: GooglePlaceItem[];
  status: string;
}

function buildMapsUrl(name: string): string {
  const encodedName = encodeURIComponent(name);
  return `https://www.google.com/maps/search/?api=1&query=${encodedName}&query_place_id=`;
}

export async function searchPlaces(
  query: string,
  location: string,
  maxResults = 5
): Promise<MapsResponse> {
  const validationError = validateInput(query, location);
  if (validationError) {
    return {
      success: false,
      error: validationError,
      code: 400,
    };
  }

  if (!GOOGLE_MAPS_API_KEY) {
    return {
      success: false,
      error:
        'Google Maps API key not configured. Set GOOGLE_MAPS_API_KEY in environment.',
      code: 503,
    };
  }

  try {
    const searchQuery = `${query.trim()} in ${location.trim()}`;
    const encodedQuery = encodeURIComponent(searchQuery);

    const response = await fetch(
      `${GOOGLE_PLACES_API_URL}/textsearch/json?query=${encodedQuery}&key=${GOOGLE_MAPS_API_KEY}`
    );

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        error: `Google Places API error: ${response.statusText} - ${errorText}`,
        code: 502,
      };
    }

    const data = (await response.json()) as GooglePlacesResponse;

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      const errorMessages: Record<string, string> = {
        INVALID_REQUEST: 'Invalid request to Google Places API',
        OVER_QUERY_LIMIT: 'Google Places API rate limit exceeded',
        REQUEST_DENIED: 'Google Places API request denied - check API key',
        UNKNOWN_ERROR: 'Unknown error from Google Places API',
        ZERO_RESULTS: 'No results found for the query',
      };
      return {
        success: false,
        error:
          errorMessages[data.status] ||
          `Google Places API returned status: ${data.status}`,
        code: 502,
      };
    }

    const places: PlaceResult[] = data.results
      .slice(0, maxResults)
      .map((place) => {
        const lat = place.geometry.location.lat;
        const lng = place.geometry.location.lng;
        const name = place.name;

        const mapsUrl = buildMapsUrl(name);

        return {
          name,
          lat,
          lng,
          mapsUrl,
          address: place.formatted_address,
          rating: place.rating,
        };
      });

    return { success: true, data: places };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    return {
      success: false,
      error: `Maps service error: ${errorMessage}`,
      code: 500,
    };
  }
}
