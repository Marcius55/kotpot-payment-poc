import type { FetchResult } from "./types.ts";

const userAgent =
  "KotpotPricePOC/0.1 (+https://github.com/Marcius55/kotpot-payment-poc)";

export async function fetchJson(
  url: string,
  extraHeaders: Record<string, string> = {},
): Promise<FetchResult> {
  const startedAt = performance.now();
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": userAgent, ...extraHeaders },
      signal: AbortSignal.timeout(15_000),
    });
    const elapsedMs = Math.round(performance.now() - startedAt);
    if (!response.ok) {
      return { ok: false, status: response.status, elapsedMs, error: `HTTP ${response.status}` };
    }
    return { ok: true, status: response.status, elapsedMs, data: await response.json() };
  } catch (error) {
    return {
      ok: false,
      status: null,
      elapsedMs: Math.round(performance.now() - startedAt),
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export function ageInDays(date: string | null): number | null {
  if (!date) return null;
  const timestamp = Date.parse(date);
  if (!Number.isFinite(timestamp)) return null;
  return Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
}

export function calculateError(
  actualPrice: number | null,
  observedPrice: number | null,
): { absoluteErrorEur: number | null; percentageError: number | null } {
  if (actualPrice === null || observedPrice === null || observedPrice === 0) {
    return { absoluteErrorEur: null, percentageError: null };
  }
  const absoluteErrorEur = Math.abs(actualPrice - observedPrice);
  return {
    absoluteErrorEur: Number(absoluteErrorEur.toFixed(2)),
    percentageError: Number(((absoluteErrorEur / observedPrice) * 100).toFixed(1)),
  };
}
