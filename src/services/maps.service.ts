const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || "DUMMY_API_KEY_FOR_DEV";
const GOOGLE_PLACES_API_URL = "https://maps.googleapis.com/maps/api/place";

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

export class MapsService {
  private apiKey: string;

  constructor(apiKey = GOOGLE_MAPS_API_KEY) {
    this.apiKey = apiKey;
  }

  private buildMapsUrl(lat: number, lng: number, name: string): string {
    const encodedName = encodeURIComponent(name);
    return `https://www.google.com/maps/search/?api=1&query=${encodedName}&query_place_id=`;
  }

  async searchPlaces(query: string, location: string, maxResults = 5): Promise<MapsResponse> {
    if (!this.apiKey || this.apiKey === "DUMMY_API_KEY_FOR_DEV") {
      return {
        success: false,
        error: "Google Maps API key not configured. Set GOOGLE_MAPS_API_KEY in environment.",
        code: 503,
      };
    }

    try {
      const searchQuery = `${query} in ${location}`;
      const encodedQuery = encodeURIComponent(searchQuery);

      const response = await fetch(
        `${GOOGLE_PLACES_API_URL}/textsearch/json?query=${encodedQuery}&key=${this.apiKey}`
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

      if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
        const errorMessages: Record<string, string> = {
          INVALID_REQUEST: "Invalid request to Google Places API",
          OVER_QUERY_LIMIT: "Google Places API rate limit exceeded",
          REQUEST_DENIED: "Google Places API request denied - check API key",
          UNKNOWN_ERROR: "Unknown error from Google Places API",
          ZERO_RESULTS: "No results found for the query",
        };
        return {
          success: false,
          error: errorMessages[data.status] || `Google Places API returned status: ${data.status}`,
          code: 502,
        };
      }

      const places: PlaceResult[] = data.results.slice(0, maxResults).map((place) => ({
        name: place.name,
        lat: place.geometry.location.lat,
        lng: place.geometry.location.lng,
        mapsUrl: this.buildMapsUrl(
          place.geometry.location.lat,
          place.geometry.location.lng,
          place.name
        ),
        address: place.formatted_address,
        rating: place.rating,
      }));

      return { success: true, data: places };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        error: `Maps service error: ${errorMessage}`,
        code: 500,
      };
    }
  }

  async healthCheck(): Promise<{ status: string; apiKeyConfigured: boolean; error?: string }> {
    if (!this.apiKey || this.apiKey === "DUMMY_API_KEY_FOR_DEV") {
      return {
        status: "unconfigured",
        apiKeyConfigured: false,
        error: "API key not configured",
      };
    }

    return {
      status: "ready",
      apiKeyConfigured: true,
    };
  }
}

export const mapsService = new MapsService();
