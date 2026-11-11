import { ProviderError } from "../types";

export function serverKey(): string {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) {
    throw new ProviderError(
      "Google Maps server key is not configured. Set GOOGLE_MAPS_SERVER_KEY in .env.local (see README).",
      503,
    );
  }
  return key;
}

export async function googleFetch<T>(url: string, init: RequestInit & { fieldMask?: string }): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Goog-Api-Key": serverKey(),
    ...(init.fieldMask ? { "X-Goog-FieldMask": init.fieldMask } : {}),
    ...((init.headers as Record<string, string>) ?? {}),
  };
  const res = await fetch(url, { ...init, headers, cache: "no-store" });
  const text = await res.text();
  if (!res.ok) {
    let msg = `Google API error (${res.status})`;
    try {
      const j = JSON.parse(text);
      const err = Array.isArray(j) ? j[0]?.error : j?.error;
      if (err?.message) msg = `Google Maps Platform: ${err.message}`;
    } catch {}
    throw new ProviderError(msg, res.status === 403 || res.status === 401 ? 503 : 502);
  }
  return text ? (JSON.parse(text) as T) : ({} as T);
}

export function parseDuration(d?: string): number | undefined {
  if (!d) return undefined;
  const n = parseFloat(d.replace(/s$/, ""));
  return isFinite(n) ? n : undefined;
}
