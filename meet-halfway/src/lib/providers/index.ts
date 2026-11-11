import type { Providers } from "./types";
import { googleGeocoding } from "./google/geocoding";
import { googlePlaces } from "./google/places";
import { googleRouting } from "./google/routing";

/**
 * Single place to swap mapping providers. Everything else in the app talks
 * to the interfaces in ./types, never to Google directly.
 */
export function getProviders(): Providers {
  return { geocoding: googleGeocoding, places: googlePlaces, routing: googleRouting };
}

export { ProviderError } from "./types";
