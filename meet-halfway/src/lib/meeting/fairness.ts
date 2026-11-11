import type { FairnessSummary, TravelEstimate } from "../types";

/**
 * Primary objective: smallest gap between the longest and shortest journey.
 * Secondary objective: lower average journey. Both are visible to the user.
 */
export function summarise(estimates: TravelEstimate[]): FairnessSummary {
  const durations = estimates.filter((e) => e.kind === "route" && e.durationSec != null).map((e) => e.durationSec!);
  const complete = durations.length === estimates.length && durations.length > 0;
  if (!durations.length) {
    return { averageSec: Infinity, shortestSec: Infinity, longestSec: Infinity, spreadSec: Infinity, score: Infinity, complete: false };
  }
  const shortestSec = Math.min(...durations);
  const longestSec = Math.max(...durations);
  const averageSec = durations.reduce((a, b) => a + b, 0) / durations.length;
  const spreadSec = longestSec - shortestSec;
  const score = spreadSec + 0.5 * averageSec + (complete ? 0 : 1e9);
  return { averageSec, shortestSec, longestSec, spreadSec, score, complete };
}

export function compareFairness(a: FairnessSummary, b: FairnessSummary): number {
  return a.score - b.score;
}
