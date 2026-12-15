# Grocery-price API comparison POC

This POC tests whether PrijsProfeet, Open Food Facts and Open Prices provide enough Belgian grocery data for Kotpot. It measures the sources before choosing one.

## What it tests

- product and price coverage;
- exact barcode matching versus approximate text matching;
- Belgian retailer and price-observation freshness;
- API response success and speed;
- price error after a manually observed price is added;
- licensing and dependency limitations.

## Run

Requirement: Node.js 24 or newer.

```powershell
cd pocs/grocery-price-api
npm run compare
```

The first run needs no API key. It uses PrijsProfeet's public promotion search. A free or trial key can optionally be supplied in the terminal:

```powershell
$env:PRIJSPROFEET_API_KEY = "your-own-key"
npm run compare
```

Never commit the key.

Results are written to `results/latest.md` and `results/latest.json`.

## Test basket

`fixtures/belgian-basket.json` contains six packaged products with real barcodes and four generic ingredients. Add a manually checked Belgian shelf price and date to `observedPriceEur` and `observedAt` to calculate price error. Do not scrape a supermarket website for this baseline; use a receipt or a price checked manually.

## Important interpretation

- Open Food Facts supplies product metadata, not live supermarket prices.
- Open Prices is queried only for EUR observations at Belgian locations.
- PrijsProfeet's free search covers promotions, not every regular shelf price.
- A text result is marked approximate and is never treated as the same SKU.
- A missing result is useful evidence about coverage, not a POC failure.

## Attribution and licensing

- Product metadata: [Open Food Facts](https://world.openfoodfacts.org/) under ODbL/DbCL terms.
- Community price observations: [Open Prices](https://prices.openfoodfacts.org/) under ODbL terms.
- Belgian promotions: [PrijsProfeet](https://www.prijsprofeet.be/) under its API terms; visible attribution is required on the free tier.

Keep provider data and provenance separate. Do not publish a merged downloadable dataset containing PrijsProfeet data.

## Research

See [`../../docs/grocery-price-api-poc-research.md`](../../docs/grocery-price-api-poc-research.md) for the full source evaluation and acceptance criteria.
