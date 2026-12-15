# Grocery-price API comparison

Generated: 2026-12-13T20:31:29.582Z

This report compares a fixed Belgian test basket. A found product is not automatically a current or exact price.

## Summary

| Provider | HTTP success | Any result | Price result | Exact EAN matches | Median price age | Median response |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Open Food Facts | 60% | 6/10 | 0/10 | 6 | — | 45 ms |
| Open Prices | 60% | 1/10 | 1/10 | 1 | 660 days | 66 ms |
| PrijsProfeet | 100% | 10/10 | 10/10 | 0 | 0 days | 95 ms |

## Item results

| Item | Provider | Status | Product | API price | Baseline | Error | Match | Retailer | Date/age | Note |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- |
| Nutella 400 g | Open Food Facts | ok | Nutella | — | €3.59 | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| Nutella 400 g | Open Prices | ok | Nutella | €3.59 | €3.59 | 0% | exact_barcode | Carrefour Market | 2025-02-21 (660d) | Latest Belgian observation returned by Open Prices. |
| Nutella 400 g | PrijsProfeet | ok | Exosud – 400g of | €3.49 | €3.59 | — | approximate_text | intermarche | 2026-12-13T02:23:49.845000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Coca-Cola Original 330 ml | Open Food Facts | ok | Coca-Cola Original | — | — | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| Coca-Cola Original 330 ml | Open Prices | ok | — | — | — | — | none | — | — | No Belgian price observation found for this barcode. |
| Coca-Cola Original 330 ml | PrijsProfeet | ok | Coca-Cola | €10.84 | — | — | approximate_text | jumbo_be | 2026-12-13T03:07:10.096000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Barilla Spaghetti No. 5 500 g | Open Food Facts | ok | Spaghetti Nº5 | — | €1.59 | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| Barilla Spaghetti No. 5 500 g | Open Prices | ok | — | — | €1.59 | — | none | — | — | No Belgian price observation found for this barcode. |
| Barilla Spaghetti No. 5 500 g | PrijsProfeet | ok | Barilla Fusilli \| Al Bronzo | €2.35 | €1.59 | — | approximate_text | delhaize | 2026-12-13T00:46:45.574000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Lotus Biscoff Smooth 400 g | Open Food Facts | ok | Biscoff Smooth | — | €2.55 | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| Lotus Biscoff Smooth 400 g | Open Prices | ok | — | — | €2.55 | — | none | — | — | No Belgian price observation found for this barcode. |
| Lotus Biscoff Smooth 400 g | PrijsProfeet | ok | Lotus Biscoff | €1.99 | €2.55 | — | approximate_text | carrefour | 2026-12-13T01:40:33.669000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| LU Prince 300 g | Open Food Facts | ok | Prince | — | €1.59 | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| LU Prince 300 g | Open Prices | ok | — | — | €1.59 | — | none | — | — | No Belgian price observation found for this barcode. |
| LU Prince 300 g | PrijsProfeet | ok | LU Cha-Cha | €3.42 | €1.59 | — | approximate_text | colruyt | 2026-12-13T01:38:50.908000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Alpro Almond Unsweetened 1 L | Open Food Facts | ok | Geröstete Mandel Ohne Zucker | — | — | — | exact_barcode | — | — | Product metadata only; Open Food Facts is not a live-price source. |
| Alpro Almond Unsweetened 1 L | Open Prices | ok | — | — | — | — | none | — | — | No Belgian price observation found for this barcode. |
| Alpro Almond Unsweetened 1 L | PrijsProfeet | ok | Persyn Ijsstronk – 1l | €2.29 | — | — | approximate_text | intermarche | 2026-12-13T02:23:49.824000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Onions 1 kg | Open Food Facts | not_applicable | — | — | — | — | none | — | — | Skipped: an exact packaged-product lookup requires a barcode. |
| Onions 1 kg | Open Prices | not_applicable | — | — | — | — | none | — | — | Skipped: this POC uses exact barcode prices, not category guesses. |
| Onions 1 kg | PrijsProfeet | ok | Lu Lulu ABC – 400g of 1kg | €3.49 | — | — | approximate_text | intermarche | 2026-11-30T02:23:11.907000 (13d) | Approximate text result; it must not be presented as an exact product match. |
| Garlic | Open Food Facts | not_applicable | — | — | — | — | none | — | — | Skipped: an exact packaged-product lookup requires a barcode. |
| Garlic | Open Prices | not_applicable | — | — | — | — | none | — | — | Skipped: this POC uses exact barcode prices, not category guesses. |
| Garlic | PrijsProfeet | ok | Garcia Baquero manchego 3m gerijpt | €5.20 | — | — | approximate_text | colruyt | 2026-12-13T01:38:51.131000 (0d) | Approximate text result; it must not be presented as an exact product match. |
| Chicken breast 1 kg | Open Food Facts | not_applicable | — | — | — | — | none | — | — | Skipped: an exact packaged-product lookup requires a barcode. |
| Chicken breast 1 kg | Open Prices | not_applicable | — | — | — | — | none | — | — | Skipped: this POC uses exact barcode prices, not category guesses. |
| Chicken breast 1 kg | PrijsProfeet | ok | Lu Lulu ABC – 400g of 1kg | €3.49 | — | — | approximate_text | intermarche | 2026-11-30T02:23:11.907000 (13d) | Approximate text result; it must not be presented as an exact product match. |
| Olive oil 1 L | Open Food Facts | not_applicable | — | — | — | — | none | — | — | Skipped: an exact packaged-product lookup requires a barcode. |
| Olive oil 1 L | Open Prices | not_applicable | — | — | — | — | none | — | — | Skipped: this POC uses exact barcode prices, not category guesses. |
| Olive oil 1 L | PrijsProfeet | ok | Olijven & Antipasti Père Olive | €2.09 | — | — | approximate_text | intermarche | 2026-12-13T02:23:49.844000 (0d) | Approximate text result; it must not be presented as an exact product match. |

## Interpretation rules

- Open Food Facts is evaluated as product metadata, not as a price provider.
- Open Prices results are restricted to Belgian locations and EUR.
- PrijsProfeet free search contains current promotions, not the complete shelf-price catalogue.
- Approximate text matches are never counted as exact product matches.
- Accuracy stays uncalculated until manually observed prices are added to the fixture.

## Licensing reminder

Open Food Facts and Open Prices require ODbL attribution/share-alike compliance. PrijsProfeet data remains under its separate API terms and must not be republished as an open combined dataset.
