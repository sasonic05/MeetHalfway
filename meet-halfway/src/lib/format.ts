export function formatDuration(sec: number | undefined | null): string {
  if (sec == null || !isFinite(sec)) return "—";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatDistance(meters: number | undefined, unit: "metric" | "imperial" = "metric"): string {
  if (meters == null) return "";
  if (unit === "imperial") {
    const mi = meters / 1609.344;
    return mi < 0.2 ? `${Math.round(meters * 3.28084)} ft` : `${mi.toFixed(1)} mi`;
  }
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
