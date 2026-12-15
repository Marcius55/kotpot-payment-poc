import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { queryOpenFoodFacts } from "./open-food-facts.ts";
import { queryOpenPrices } from "./open-prices.ts";
import { queryPrijsProfeet } from "./prijsprofeet.ts";
import { buildMarkdownReport } from "./report.ts";
import type { BasketItem, ProviderResult } from "./types.ts";

const sourceDirectory = dirname(fileURLToPath(import.meta.url));
const pocDirectory = dirname(sourceDirectory);
const fixturePath = join(pocDirectory, "fixtures", "belgian-basket.json");
const resultsDirectory = join(pocDirectory, "results");
const items = JSON.parse(await readFile(fixturePath, "utf8")) as BasketItem[];
const results: ProviderResult[] = [];

for (const item of items) {
  console.log(`Checking ${item.name}...`);
  results.push(await queryOpenFoodFacts(item));
  results.push(await queryOpenPrices(item));
  results.push(await queryPrijsProfeet(item));
}

const generatedAt = new Date().toISOString();
const payload = { generatedAt, basketSize: items.length, results };

await mkdir(resultsDirectory, { recursive: true });
await writeFile(join(resultsDirectory, "latest.json"), `${JSON.stringify(payload, null, 2)}\n`);
await writeFile(
  join(resultsDirectory, "latest.md"),
  buildMarkdownReport(items, results, generatedAt),
);

console.log(`\nSaved ${results.length} normalized results:`);
console.log(join(resultsDirectory, "latest.md"));
