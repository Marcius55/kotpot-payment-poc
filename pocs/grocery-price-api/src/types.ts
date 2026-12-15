export type BasketItem = {
  id: string;
  name: string;
  kind: "packaged" | "generic";
  barcode: string | null;
  query: string;
  observedPriceEur: number | null;
  observedAt: string | null;
  observedRetailer: string | null;
  observedSourceUrl: string | null;
};

export type ProviderName = "Open Food Facts" | "Open Prices" | "PrijsProfeet";

export type ProviderResult = {
  itemId: string;
  itemName: string;
  provider: ProviderName;
  status: "ok" | "not_applicable" | "error";
  httpStatus: number | null;
  responseTimeMs: number;
  productFound: boolean;
  priceFound: boolean;
  exactBarcodeMatch: boolean;
  matchType: "exact_barcode" | "approximate_text" | "none";
  productName: string | null;
  barcode: string | null;
  retailer: string | null;
  countryCode: string | null;
  priceEur: number | null;
  observedAt: string | null;
  ageDays: number | null;
  absoluteErrorEur: number | null;
  percentageError: number | null;
  sourceUrl: string;
  note: string;
};

export type FetchResult =
  | { ok: true; status: number; elapsedMs: number; data: unknown }
  | { ok: false; status: number | null; elapsedMs: number; error: string };
