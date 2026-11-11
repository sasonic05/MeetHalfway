import type { ResolvedLocation } from "../../types";
import type { GeocodingProvider } from "../types";
import { googleFetch } from "./common";

interface AutocompleteResp {
  suggestions?: Array<{
    placePrediction?: {
      placeId: string;
      text?: { text: string };
      structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } };
    };
  }>;
}

interface PlaceResp {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
}

export const googleGeocoding: GeocodingProvider = {
  async autocomplete(input, opts) {
    const body: Record<string, unknown> = { input };
    if (opts?.sessionToken) body.sessionToken = opts.sessionToken;
    if (opts?.bias) {
      body.locationBias = { circle: { center: { latitude: opts.bias.lat, longitude: opts.bias.lng }, radius: 50000 } };
    }
    const data = await googleFetch<AutocompleteResp>("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return (data.suggestions ?? [])
      .map((s) => s.placePrediction)
      .filter((p): p is NonNullable<typeof p> => !!p)
      .map((p) => ({
        placeId: p.placeId,
        mainText: p.structuredFormat?.mainText?.text ?? p.text?.text ?? "",
        secondaryText: p.structuredFormat?.secondaryText?.text ?? "",
        fullText: p.text?.text ?? "",
      }));
  },

  async placeDetails(placeId, opts) {
    const qs = opts?.sessionToken ? `?sessionToken=${encodeURIComponent(opts.sessionToken)}` : "";
    const p = await googleFetch<PlaceResp>(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}${qs}`, {
      method: "GET",
      fieldMask: "id,displayName,formattedAddress,location",
    });
    if (!p.location) throw new Error("Place has no location");
    const loc: ResolvedLocation = {
      lat: p.location.latitude,
      lng: p.location.longitude,
      label: p.displayName?.text ?? p.formattedAddress ?? placeId,
      address: p.formattedAddress,
      placeId: p.id,
    };
    return loc;
  },

  async geocodeText(query) {
    // Places Text Search handles addresses, landmarks, intersections and campuses worldwide.
    const data = await googleFetch<{ places?: PlaceResp[] }>("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      fieldMask: "places.id,places.displayName,places.formattedAddress,places.location",
      body: JSON.stringify({ textQuery: query, maxResultCount: 1 }),
    });
    const p = data.places?.[0];
    if (!p?.location) return null;
    return {
      lat: p.location.latitude,
      lng: p.location.longitude,
      label: p.displayName?.text ?? p.formattedAddress ?? query,
      address: p.formattedAddress,
      placeId: p.id,
    };
  },
};
