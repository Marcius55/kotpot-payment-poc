import { fetchJson } from "./http.ts";
import { asRecord, stringField } from "./json.ts";
import type { BasketItem, ProviderResult } from "./types.ts";

export async function queryOpenFoodFacts(item: BasketItem): Promise<ProviderResult> {
  if (!item.barcode) {
    return {
      itemId: item.id,
      itemName: item.name,
      provider: "Open Food Facts",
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
      countryCode: null,
      priceEur: null,
      observedAt: null,
      ageDays: null,
      absoluteErrorEur: null,
      percentageError: null,
      sourceUrl: "https://world.openfoodfacts.org/",
      note: "Skipped: an exact packaged-product lookup requires a barcode.",
    };
  }

  const sourceUrl = `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(item.barcode)}?fields=code,product_name,brands,quantity,countries_tags`;
  const response = await fetchJson(sourceUrl);

  if (!response.ok) {
    return {
      itemId: item.id,
      itemName: item.name,
      provider: "Open Food Facts",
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
      countryCode: null,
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
  const product = asRecord(root?.product);
  const returnedBarcode = stringField(product, "code");
  const productFound = product !== null;
  const exactBarcodeMatch = returnedBarcode === item.barcode;

  return {
    itemId: item.id,
    itemName: item.name,
    provider: "Open Food Facts",
    status: "ok",
    httpStatus: response.status,
    responseTimeMs: response.elapsedMs,
    productFound,
    priceFound: false,
    exactBarcodeMatch,
    matchType: exactBarcodeMatch ? "exact_barcode" : "none",
    productName: stringField(product, "product_name"),
    barcode: returnedBarcode,
    retailer: null,
    countryCode: null,
    priceEur: null,
    observedAt: null,
    ageDays: null,
    absoluteErrorEur: null,
    percentageError: null,
    sourceUrl,
    note: productFound
      ? "Product metadata only; Open Food Facts is not a live-price source."
      : "No product returned for this barcode.",
  };
}
