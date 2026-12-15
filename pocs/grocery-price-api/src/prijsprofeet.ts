import { ageInDays, calculateError, fetchJson } from "./http.ts";
import { asRecord, asRecords, numberField, stringField } from "./json.ts";
import type { BasketItem, ProviderResult } from "./types.ts";

function normalizedBarcode(record: Record<string, unknown>): string | null {
  return stringField(record, "ean", "barcode", "gtin");
}

export async function queryPrijsProfeet(item: BasketItem): Promise<ProviderResult> {
  const parameters = new URLSearchParams({ q: item.query, page_size: "10" });
  const sourceUrl = `https://www.prijsprofeet.be/api/v1/search?${parameters}`;
  const apiKey = process.env.PRIJSPROFEET_API_KEY;
  const response = await fetchJson(sourceUrl, apiKey ? { "X-API-Key": apiKey } : {});

  if (!response.ok) {
    return {
      itemId: item.id,
      itemName: item.name,
      provider: "PrijsProfeet",
      status: "error",
      httpStatus: response.status,
      responseTimeMs: response.elapsedMs,
      productFound: false,
      priceFound: false,
      exactBarcodeMatch: false,
      matchType: "none",
      productName: null,
      barcode: item.barcode,
      retailer: null,
      countryCode: "BE",
      priceEur: null,
      observedAt: null,
      ageDays: null,
      absoluteErrorEur: null,
      percentageError: null,
      sourceUrl,
      note: response.error,
    };
  }

  const root = asRecord(response.data);
  const results = asRecords(root?.results);
  const exact = item.barcode
    ? results.find((result) => normalizedBarcode(result) === item.barcode)
    : undefined;
  const selected = exact ?? results[0] ?? null;
  const returnedBarcode = selected ? normalizedBarcode(selected) : null;
  const exactBarcodeMatch = item.barcode !== null && returnedBarcode === item.barcode;
  const priceEur = numberField(selected, "price", "current_price", "promo_price");
  const observedAt = stringField(selected, "extracted_at", "valid_from", "price_changed_at");
  const errors = calculateError(
    priceEur,
    exactBarcodeMatch ? item.observedPriceEur : null,
  );

  return {
    itemId: item.id,
    itemName: item.name,
    provider: "PrijsProfeet",
    status: "ok",
    httpStatus: response.status,
    responseTimeMs: response.elapsedMs,
    productFound: selected !== null,
    priceFound: priceEur !== null,
    exactBarcodeMatch,
    matchType: exactBarcodeMatch ? "exact_barcode" : selected ? "approximate_text" : "none",
    productName: stringField(selected, "name", "product_name", "title"),
    barcode: returnedBarcode,
    retailer: stringField(selected, "retailer", "retailer_name", "supermarket"),
    countryCode: "BE",
    priceEur,
    observedAt,
    ageDays: ageInDays(observedAt),
    ...errors,
    sourceUrl,
    note:
      selected === null
        ? "No current promotion found. The free endpoint is not a complete shelf-price catalogue."
        : exactBarcodeMatch
          ? "Exact EAN result from the free promotion search."
          : "Approximate text result; it must not be presented as an exact product match.",
  };
}
