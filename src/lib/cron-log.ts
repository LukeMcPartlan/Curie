import { Prisma } from "@prisma/client";
import { db } from "./db";

export const EXPECTED_INTERVAL_MIN = 5;
const KEEP_DAYS = 14;

/** Run a scheduled job and record the run (time, result or error) for the Admin page. */
export async function recordRun<T>(job: string, fn: () => Promise<T>): Promise<T> {
  const run = await db.cronRun.create({ data: { job } });
  try {
    const result = await fn();
    await db.cronRun.update({
      where: { id: run.id },
      data: { ok: true, finishedAt: new Date(), summary: result as unknown as Prisma.InputJsonValue },
    });
    return result;
  } catch (e) {
    await db.cronRun.update({
      where: { id: run.id },
      data: { ok: false, finishedAt: new Date(), error: (e as Error).message?.slice(0, 1000) ?? String(e) },
    });
    throw e;
  } finally {
    await db.cronRun.deleteMany({ where: { startedAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } } });
  }
}

export type JobHealth = "healthy" | "late" | "failing" | "never";

/** Pure: judge the timer from recent runs (newest first). */
export function jobHealth(runs: { startedAt: Date; ok: boolean }[], now = new Date()): JobHealth {
  if (runs.length === 0) return "never";
  if (!runs[0].ok) return "failing";
  const minsAgo = (now.getTime() - runs[0].startedAt.getTime()) / 60_000;
  return minsAgo <= EXPECTED_INTERVAL_MIN * 2 + 1 ? "healthy" : "late";
}
