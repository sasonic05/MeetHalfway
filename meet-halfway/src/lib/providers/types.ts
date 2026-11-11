import type { LatLng, ResolvedLocation, TravelMode, Venue, VenueCategory } from "../types";

export interface AutocompleteSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
}

export interface GeocodingProvider {
  autocomplete(input: string, opts?: { sessionToken?: string; bias?: LatLng }): Promise<AutocompleteSuggestion[]>;
  placeDetails(placeId: string, opts?: { sessionToken?: string }): Promise<ResolvedLocation>;
  geocodeText(query: string): Promise<ResolvedLocation | null>;
}

export interface PlacesProvider {
  searchNearby(center: LatLng, radiusMeters: number, categories: VenueCategory[], max: number): Promise<Venue[]>;
}

export interface MatrixElement {
  originIndex: number;
  destinationIndex: number;
  ok: boolean;
  durationSec?: number;
  distanceMeters?: number;
  reason?: string;
}

export interface MatrixResult {
  elements: MatrixElement[];
  trafficAware: boolean;
}

export interface RouteResult {
  ok: boolean;
  encodedPolyline?: string;
  durationSec?: number;
  distanceMeters?: number;
  trafficAware: boolean;
  reason?: string;
}

export interface RoutingProvider {
  /** Travel times from every origin to every destination for one travel mode. */
  matrix(origins: LatLng[], destinations: LatLng[], mode: TravelMode): Promise<MatrixResult>;
  route(origin: LatLng, destination: LatLng, mode: TravelMode): Promise<RouteResult>;
  /** Max origins × destinations per matrix call for this mode. */
  maxMatrixElements(mode: TravelMode): number;
}

export interface Providers {
  geocoding: GeocodingProvider;
  places: PlacesProvider;
  routing: RoutingProvider;
}

export class ProviderError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}
