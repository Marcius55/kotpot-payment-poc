# Grocery-price data research and POC decision

## Decision

Kotpot should not claim to show live or complete Belgian supermarket prices in this POC. The available sources do not jointly provide enough coverage, freshness, matching and licence compatibility for that claim.

The recommended POC is an **AI-assisted grocery budget estimate**:

1. The host enters structured ingredients and quantities.
2. The backend asks OpenAI for estimated EUR prices in a fixed JSON structure.
3. The UI clearly labels the result **estimate, not live supermarket price** and shows confidence.
4. The host edits or confirms every price.
5. PostgreSQL stores the original estimate and the host-confirmed value separately.
6. The POC compares estimates with three manually checked Belgian baskets or receipts and records the error.

This tests the risky AI workflow without pretending that incomplete third-party data is authoritative.

## Evaluation against the teacher's five questions

### 1. Data coverage

**PrijsProfeet** has the best Belgian retailer coverage. It lists Albert Heijn, Aldi, Bio-Planet, Carrefour, Colruyt, Delhaize, Intermarché, Jumbo, Lidl and Spar and says promotions are refreshed daily. Coverage is uneven: EAN coverage is near-complete for Albert Heijn, Bio-Planet, Colruyt and Delhaize, partial for Intermarché, and absent for several other chains. Regular shelf prices, cross-retailer matching and recipe-ingredient matching are Pro features; the recipe matcher is beta. The free tier is mainly suitable for searching promotions, not estimating a complete normal-price recipe basket. [PrijsProfeet coverage](https://www.prijsprofeet.be/en/supermarket-api/) [PrijsProfeet plans](https://www.prijsprofeet.be/en/api)

**Open Food Facts** is primarily product metadata: barcode, name, brand, quantity, ingredients and nutrition. It is not a supermarket-price source. Its API can enrich a product identified by barcode, but it does not solve the question “what will this ingredient cost in a Belgian shop?” Open Food Facts also warns that its volunteer-provided data is not guaranteed accurate, complete or reliable. [Open Food Facts API](https://openfoodfacts.github.io/openfoodfacts-server/api/)

**Open Prices** contains price observations, proofs and shop locations, but current Belgian coverage is too small for a dependable shopping basket. A live API check on 13 December 2026 returned **2,655 Belgian price observations across 147 locations**, compared with 359,172 prices globally. The same check found **0 Belgian observations dated in the previous 7 days, 34 in the previous 30 days, and 322 in the previous six months**. A few stores account for much of the Belgian data, so a national supermarket comparison would be misleading. The measurement used the official [country statistics endpoint](https://prices.openfoodfacts.org/api/v1/locations/osm/countries), the [locations endpoint](https://prices.openfoodfacts.org/api/v1/locations) and date filters documented by the [prices API](https://openfoodfacts.github.io/documentation/docs/Open-prices/prices/prices_list/).

**Conclusion:** PrijsProfeet is promising for a future licensed integration; Open Prices and Open Food Facts are not sufficient for complete Belgian recipe pricing today.

### 2. Accuracy and freshness

PrijsProfeet refreshes promotions daily and includes validity fields, but calls its prices indicative and recommends checking with the retailer. Some validity end dates are estimates, loyalty prices have conditions, and Colruyt can vary by store. Its terms also require price data not to be cached longer than 24 hours. [PrijsProfeet usage guidance](https://www.prijsprofeet.be/en/supermarket-api/) [PrijsProfeet API terms](https://www.prijsprofeet.be/fr/conditions-api)

Open Prices has stronger evidence per observation: a price can be linked to a receipt or shelf-image proof, location and date. It validates records, detects duplicates, runs outlier checks, supports moderation and keeps history. These controls improve traceability but do not make sparse or old Belgian observations current. [Open Prices data quality](https://openfoodfacts.github.io/open-prices/topics/data-quality/) [Open Prices history](https://openfoodfacts.github.io/open-prices/topics/history/) [Open Prices data model](https://openfoodfacts.github.io/open-prices/topics/core/)

AI output is an estimate, not observed market data. OpenAI states that model output may be inaccurate and should be evaluated with human review. Therefore Kotpot must require host confirmation and validate the POC against real receipts or manually checked retailer prices. [OpenAI accuracy terms](https://platform.openai.com/policies/terms-of-use/)

### 3. Product matching

EAN/GTIN is the safest exact match for a packaged product. Open Food Facts normalizes barcodes, and Open Prices links barcode prices to Open Food Facts products. [Open Food Facts barcode normalization](https://openfoodfacts.github.io/openfoodfacts-server/api/ref-barcode-normalization/) [Open Prices model](https://openfoodfacts.github.io/open-prices/topics/core/)

PrijsProfeet can match exactly by EAN where a retailer supplies one. Where no barcode exists, matching by name, brand, category or pack size is approximate; for some chains it does not offer cross-retailer matching at all. Generic recipe ingredients such as “2 onions” also do not identify a specific SKU, pack size, quality or store. [PrijsProfeet matching coverage](https://www.prijsprofeet.be/en/supermarket-api/)

**Conclusion:** never silently treat text similarity as product identity. Store the source, barcode when available, quantity/unit and a match-confidence value. Require host review for approximate matches.

### 4. Licensing

PrijsProfeet allows commercial use on its free tier with visible attribution on every screen containing its data. It permits storage while the plan remains active, forbids republishing the dataset or exposing it through another API, and requires deletion within 14 days after the plan ends. Kotpot would need to follow the binding API terms and keep this vendor data separate from open datasets. [PrijsProfeet API terms summary](https://www.prijsprofeet.be/en/supermarket-api/)

Open Food Facts and Open Prices use the Open Database License (ODbL). Reuse requires attribution and share-alike. Open Food Facts explains that combining its data with another database can require the resulting database to be released openly, so it should not be merged into a proprietary source whose terms prohibit redistribution without legal review. [Open Food Facts reuse conditions](https://support.openfoodfacts.org/help/en-gb/12-api-data-reuse/94-are-there-conditions-to-use-the-api) [Open Prices data licence](https://openfoodfacts.github.io/open-prices/guides/data/)

This is a technical assessment, not legal advice. Before production, Kotpot should obtain written confirmation for the intended storage, display and combination of datasets.

### 5. Dependency risks

| Source | Main dependency risk | Mitigation |
| --- | --- | --- |
| PrijsProfeet | Paid features, rate limits, beta changes, vendor outage or changed licence | Server-side adapter, 24-hour cache, timeout, circuit breaker, keep manual entry, never expose API key |
| Open Food Facts | Rate limits, incomplete volunteer data and API changes | Custom User-Agent, cache by barcode, bulk export for large imports, provenance and fallback |
| Open Prices | Sparse/old Belgian coverage and community dependence | Treat as optional evidence only; show observation date and proof; never assume full coverage |
| OpenAI | Cost, model/API changes, probabilistic estimates and outage | Provider adapter, strict JSON schema, token limits, cached confirmed prices, manual-entry fallback |

Open Food Facts documents limits of 15 product reads and 10 searches per minute per IP, and recommends exports for larger use. [Open Food Facts rate limits](https://openfoodfacts.github.io/openfoodfacts-server/api/)

## Focused POC scope

Use one recipe with roughly eight structured ingredients and two test cases:

- **Happy path:** OpenAI returns valid estimates; backend calculates total and per-guest price; host edits one value and confirms it.
- **Fallback path:** simulate an OpenAI timeout; the UI still allows manual entry and confirmation.

Store these fields per ingredient:

- normalized ingredient, quantity and unit;
- `estimated_price_eur` and confidence;
- `confirmed_price_eur`;
- `source = ai_estimate`;
- model/prompt version and creation time;
- confirmation time.

For validation, test three fixed Belgian baskets and record estimated total, observed total, absolute error and percentage error. The POC succeeds if the full workflow is usable and transparent; it does **not** need to prove that AI estimates are exact.

## Future path

If the team later receives permission and budget for PrijsProfeet Pro, implement it behind a `PriceProvider` interface and run a coverage benchmark before production. Keep Open Food Facts/Open Prices data in provenance-separated tables so licensing and deletion rules remain manageable.
