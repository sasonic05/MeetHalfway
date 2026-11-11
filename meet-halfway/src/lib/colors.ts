export const PARTICIPANT_COLORS = [
  "#2563EB", // blue
  "#F97316", // orange
  "#8B5CF6", // purple
  "#EF4444", // red
  "#16A34A", // green
  "#EC4899", // pink
  "#0D9488", // teal
  "#CA8A04", // amber
];

export function colorForIndex(i: number): string {
  return PARTICIPANT_COLORS[i % PARTICIPANT_COLORS.length];
}

export function nextFreeColor(used: string[]): string {
  const free = PARTICIPANT_COLORS.find((c) => !used.includes(c));
  return free ?? colorForIndex(used.length);
}
