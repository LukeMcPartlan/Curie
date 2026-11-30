import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { BookingError } from "./booking";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const unauthorized = () => json({ error: "Please sign in." }, 401);

export function handleError(e: unknown) {
  if (e instanceof ZodError) return json({ error: e.issues[0]?.message ?? "Invalid request", issues: e.issues }, 400);
  if (e instanceof BookingError) return json({ error: e.message }, 409);
  console.error(e);
  return json({ error: e instanceof Error ? e.message : "Something went wrong" }, 400);
}
