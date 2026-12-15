import type { BasketItem, ProviderName, ProviderResult } from "./types.ts";

const providers: ProviderName[] = ["Open Food Facts", "Open Prices", "PrijsProfeet"];

function percentage(value: number, total: number): string {
  return total === 0 ? "0%" : `${Math.round((value / total) * 100)}%`;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function cell(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

export function buildMarkdownReport(
  items: BasketItem[],
  results: ProviderResult[],
  generatedAt: string,
): string {
  const lines = [
    "# Grocery-price API comparison",
    "",
    `Generated: ${generatedAt}`,
    "",
    "This report compares a fixed Belgian test basket. A found product is not automatically a current or exact price.",
    "",
    "## Summary",
    "",
    "| Provider | HTTP success | Any result | Price result | Exact EAN matches | Median price age | Median response |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const provider of providers) {
    const providerResults = results.filter((result) => result.provider === provider);
    const successful = providerResults.filter((result) => result.status === "ok").length;
    const products = providerResults.filter((result) => result.productFound).length;
    const prices = providerResults.filter((result) => result.priceFound).length;
    const exact = providerResults.filter((result) => result.exactBarcodeMatch).length;
    const ages = providerResults
      .map((result) => result.ageDays)
      .filter((value): value is number => value !== null);
    const responseTimes = providerResults
      .filter((result) => result.status !== "not_applicable")
      .map((result) => result.responseTimeMs);
    const medianAge = median(ages);
    const medianResponse = median(responseTimes);
    lines.push(
      `| ${provider} | ${percentage(successful, providerResults.length)} | ${products}/${items.length} | ${prices}/${items.length} | ${exact} | ${medianAge === null ? "—" : `${Math.round(medianAge)} days`} | ${medianResponse === null ? "—" : `${Math.round(medianResponse)} ms`} |`,
    );
  }

  lines.push(
    "",
    "## Item results",
    "",
    "| Item | Provider | Status | Product | API price | Baseline | Error | Match | Retailer | Date/age | Note |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |",
  );

  for (const result of results) {
    const item = items.find((candidate) => candidate.id === result.itemId);
    const price = result.priceEur === null ? "—" : `€${result.priceEur.toFixed(2)}`;
    const baseline = item?.observedPriceEur == null ? "—" : `€${item.observedPriceEur.toFixed(2)}`;
    const error = result.percentageError === null ? "—" : `${result.percentageError}%`;
    const dateAndAge = result.observedAt
      ? `${result.observedAt}${result.ageDays === null ? "" : ` (${result.ageDays}d)`}`
      : "—";
    lines.push(
      `| ${cell(result.itemName)} | ${result.provider} | ${result.status} | ${cell(result.productName)} | ${price} | ${baseline} | ${error} | ${result.matchType} | ${cell(result.retailer)} | ${dateAndAge} | ${cell(result.note)} |`,
    );
  }

  lines.push(
    "",
    "## Interpretation rules",
    "",
    "- Open Food Facts is evaluated as product metadata, not as a price provider.",
    "- Open Prices results are restricted to Belgian locations and EUR.",
    "- PrijsProfeet free search contains current promotions, not the complete shelf-price catalogue.",
    "- Approximate text matches are never counted as exact product matches.",
    "- Accuracy stays uncalculated until manually observed prices are added to the fixture.",
    "",
    "## Licensing reminder",
    "",
    "Open Food Facts and Open Prices require ODbL attribution/share-alike compliance. PrijsProfeet data remains under its separate API terms and must not be republished as an open combined dataset.",
    "",
  );
  return lines.join("\n");
}
