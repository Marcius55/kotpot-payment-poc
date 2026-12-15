# Grocery-price API POC research

## Decision to test

The teacher's feedback changes this POC from **AI price estimation** to a **comparative API coverage test**. The POC should test PrijsProfeet, Open Food Facts and Open Prices against the same small Belgian grocery basket before Kotpot chooses a provider.

This is the right sequence:

1. Open Food Facts identifies a packaged product by its barcode and supplies product metadata.
2. Open Prices may supply observed prices for that barcode at specific shops and dates.
3. PrijsProfeet supplies current Belgian promotions and, on paid/trial endpoints, shelf prices and cross-retailer matching.
4. Kotpot measures the gaps instead of assuming that any source covers a complete recipe.

## What the sources actually provide

### PrijsProfeet

- It currently lists Belgian data for Albert Heijn, Aldi, Bio-Planet, Carrefour, Colruyt, Delhaize, Intermarché, Jumbo, Lidl and Spar, refreshed daily.
- Current published promotion coverage is strong for the named chains, but barcode coverage differs greatly. It reports almost complete EAN coverage for Albert Heijn, Bio-Planet, Colruyt and Delhaize, partial coverage for Intermarché, and no EAN coverage for several other chains.
- Exact cross-retailer matching uses EAN. Name, brand and category matching is only an approximation.
- Public search, product and deal endpoints are free. Cross-retailer matching, regular shelf prices and price history require Pro. The listed Pro price is EUR 49/month, changing to EUR 59/month from 1 January 2027; a 14-day trial is available.
- The free tier requires visible attribution. Its terms allow fetched data to be kept while the plan runs, prohibit republishing the dataset or exposing it through another API, and require deletion within 14 days after the plan ends.

Sources: [PrijsProfeet Belgian coverage](https://www.prijsprofeet.be/en/supermarket-api/), [PrijsProfeet plans and limits](https://www.prijsprofeet.be/en/api)

### Open Food Facts

- Open Food Facts supplies product metadata, not reliable live supermarket prices. A product can be retrieved by barcode with `GET /api/v3/product/{code}`.
- Its data is voluntarily contributed, and its own documentation gives no assurance that it is accurate, complete or reliable.
- The database is licensed under ODbL, individual database contents under DbCL, and product images under CC BY-SA. Reuse must follow the attribution and share-alike obligations.
- API clients should identify themselves with a custom `User-Agent`; unidentified or problematic clients may be blocked. Open Food Facts recommends using staging while testing writes.

Sources: [Open Food Facts API introduction and licensing](https://openfoodfacts.github.io/openfoodfacts-server/api/), [product-by-barcode endpoint](https://openfoodfacts.github.io/documentation/docs/Product-Opener/v3/products/get-api-v3-product-code/)

### Open Prices

- Open Prices is a crowdsourced global price database. Prices link to a product barcode or category, a location, a date and a proof such as a receipt or shelf-label photo.
- Product barcodes connect Open Prices records to Open Food Facts products, so the two projects complement one another naturally.
- Its quality controls validate records, normalize barcodes, detect duplicates, run daily outlier checks, preserve history and support flags/moderation. These controls improve reliability but do not guarantee Belgian coverage or freshness.
- On 13 December 2026 the public stats endpoint reported 359,172 prices globally and 154,713 products with at least one price. Those global totals do not show how many useful records exist in Belgium; the POC must measure the Belgian subset.
- Data exports are regenerated daily and are licensed under ODbL. The project warns reusers not to combine the open dataset with non-free data that cannot legally be released under the licence.

Sources: [Open Prices data model](https://openfoodfacts.github.io/open-prices/topics/core/), [data-quality controls](https://openfoodfacts.github.io/open-prices/topics/data-quality/), [data access and licence](https://openfoodfacts.github.io/open-prices/guides/data/), [live global stats](https://prices.openfoodfacts.org/api/v1/stats), [API reference](https://prices.openfoodfacts.org/api/docs)

## Important licensing conclusion

Open Food Facts and Open Prices are both open-data sources built around ODbL and can be joined by barcode. PrijsProfeet uses separate commercial terms and prohibits redistributing its dataset.

Kotpot should therefore **query and cache each provider separately** and show source attribution. It should not publish a merged downloadable dataset or treat PrijsProfeet data as Open Prices data. A production combination needs a final licence review, especially if Kotpot creates an adapted database from both open and non-open sources.

## Focused POC

### Test basket

Create a fixed CSV or JSON fixture with 20 items bought in Belgium:

- 12 packaged products with a real EAN/barcode;
- 8 generic recipe ingredients such as onion, garlic, potatoes, chicken, rice and oil;
- products from at least Colruyt, Delhaize, Carrefour and Albert Heijn;
- expected product name, pack size, supermarket, observed shelf price and observation date recorded manually as the validation baseline.

The manual observations are only the test oracle; do not scrape supermarket websites.

### Calls to test

For every packaged barcode:

1. Query Open Food Facts for product name, brand and quantity.
2. Query Open Prices by `product_code`; keep Belgian records by checking the returned location country code, retailer/location and observation date.
3. Query PrijsProfeet search/product endpoints; if the Pro trial is used, also test shelf-price and matching endpoints.

For generic ingredients, test name/category search separately. Never silently present a fuzzy match as the same product.

### Measurements

Record one row per item and provider:

| Metric | Measurement |
| --- | --- |
| Product coverage | Did the provider return a usable product? |
| Price coverage | Did it return a Belgian price? |
| Exact match | Was the match based on the same EAN? |
| Freshness | Age in days from price observation/validity date |
| Accuracy | Absolute and percentage difference from the manually observed price |
| Completeness | Are retailer, pack size, unit price, currency and date present? |
| Reliability | HTTP success, response time and malformed/empty responses |
| Legal fit | Attribution, storage, deletion and redistribution rules |

### Acceptance criteria

The POC should not force a winner. It should report whether each source passes these explicit thresholds:

- at least 80% metadata coverage for the 12 packaged EAN products;
- at least 60% Belgian price coverage for the complete 20-item basket;
- at least 90% of claimed exact matches use the same EAN;
- median price age no more than 14 days;
- median price error no more than 10% against the manual observation;
- no undocumented fuzzy match shown as exact;
- graceful timeout/fallback when a provider fails;
- licence obligations documented before any production caching.

The thresholds are evaluation targets, not claims about the providers.

## Minimal implementation

Add one backend comparison endpoint, for example:

```text
POST /api/price-sources/compare
```

Input: the fixed 20-item fixture. Output: normalized results and the measurements above for all three sources. Store only a short-lived POC result file or development table, with provider name and retrieval timestamp on every record.

Keep API calls in the Node/Express backend, not the Vue frontend. Add timeouts, small retries, caching and a custom `User-Agent`. Do not add AI estimation until the API test shows the real coverage gaps. AI may later be a clearly labelled fallback for unmatched ingredients, never a live-price source.

## Likely decision shape

- **Open Food Facts** is suitable for barcode-based product metadata, not as the price source.
- **Open Prices** is technically compatible with Open Food Facts and has useful proof/quality mechanisms, but Belgian coverage and freshness must be measured.
- **PrijsProfeet** currently offers the clearest Belgian supermarket coverage, but regular shelf-price comparison requires a paid/trial plan and its reuse terms prevent treating it as an open dataset.
- A practical Kotpot design may use Open Food Facts for metadata, select price providers only where the POC shows sufficient coverage, and require host confirmation for missing or stale prices.
