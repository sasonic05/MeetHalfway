import { NextResponse } from "next/server";
import { ProviderError } from "./providers/types";

export function errorResponse(e: unknown): NextResponse {
  if (e instanceof ProviderError) return NextResponse.json({ error: e.message }, { status: e.status });
  const message = e instanceof Error ? e.message : "Unexpected error";
  return NextResponse.json({ error: message }, { status: 500 });
}
