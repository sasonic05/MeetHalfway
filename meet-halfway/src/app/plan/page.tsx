import type { Metadata } from "next";
import { Planner } from "@/components/Planner";

export const metadata: Metadata = { title: "Plan a meeting · Meet Halfway" };

export default function PlanPage() {
  return <Planner />;
}
