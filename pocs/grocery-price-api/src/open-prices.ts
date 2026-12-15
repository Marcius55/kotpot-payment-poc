import { ageInDays, calculateError, fetchJson } from "./http.ts";
import { asRecord, asRecords, numberField, stringField } from "./json.ts";
import type { BasketItem, ProviderResult } from "./types.ts";

export async function queryOpenPrices(item: BasketItem): Promise<ProviderResult> {
  if (!item.barcode) {
    return {
      itemId: item.id,
      itemName: item.name,
      provider: "Open Prices",
      status: "not_applicable",
      httpStatus: null,
      responseTimeMs: 0,
      productFound: false,
      priceFound: false,
      exactBarcodeMatch: false,
      matchType: "none",
      productName: null,
      barcode: null,
      retailer: null,
      countryCode: "BE",
      priceEur: null,
      observedAt: null,
      ageDays: null,
      absoluteErrorEur: null,
      percentageError: null,
      sourceUrl: "https://prices.openfoodfacts.org/",
      note: "Skipped: this POC uses exact barcode prices, not category guesses.",
    };
  }

  const parameters = new URLSearchParams({
    product_code: item.barcode,
    location__osm_address_country_code: "BE",
    currency: "EUR",
    order_by: "-date",
    size: "100",
  });
  const sourceUrl = `https://prices.openfoodfacts.org/api/v1/prices?${parameters}`;
  const response = await fetchJson(sourceUrl);

  if (!response.ok) {
    return {
      itemId: item.id,
      itemName: item.name,
      provider: "Open Prices",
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
  const prices = asRecords(root?.items);
  const latest = prices[0] ?? null;
  const product = asRecord(latest?.product);
  const location = asRecord(latest?.location);
  const returnedBarcode = stringField(latest, "product_code");
  const priceEur = numberField(latest, "price");
  const observedAt = stringField(latest, "date");
  const exactBarcodeMatch = returnedBarcode === item.barcode;
  const errors = calculateError(priceEur, item.observedPriceEur);

  return {
    itemId: item.id,
    itemName: item.name,
    provider: "Open Prices",
    status: "ok",
    httpStatus: response.status,
    responseTimeMs: response.elapsedMs,
    productFound: latest !== null,
    priceFound: priceEur !== null,
    exactBarcodeMatch,
    matchType: exactBarcodeMatch ? "exact_barcode" : "none",
    productName: stringField(product, "product_name") ?? stringField(latest, "product_name"),
    barcode: returnedBarcode ?? item.barcode,
    retailer: stringField(location, "osm_brand", "osm_name"),
    countryCode: stringField(location, "osm_address_country_code") ?? "BE",
    priceEur,
    observedAt,
    ageDays: ageInDays(observedAt),
    ...errors,
    sourceUrl,
    note:
      latest === null
        ? "No Belgian price observation found for this barcode."
        : "Latest Belgian observation returned by Open Prices.",
  };
}
