# Notices

Copyright (C) 2026 oktylab

Gramiette is licensed under the **GNU AGPL v3.0 or later** (see [LICENSE](LICENSE)).

## Food data

The data keeps its own licence. Every record in the catalogue stores its source and attribution, and
the app shows them (About, and on each product). Seven national food tables travel with the app; products
are asked for online.

| Source | Licence |
|---|---|
| [Open Food Facts](https://world.openfoodfacts.org) | Database: Open Database License (ODbL) 1.0. Product images: CC BY-SA 3.0. |
| [USDA FoodData Central](https://fdc.nal.usda.gov): Foundation Foods, SR Legacy, FNDDS | Public domain (CC0 1.0). Bundled in `src/data/foods/`. |
| [Anses-Ciqual 2025](https://doi.org/10.5281/zenodo.17550133) | Licence Ouverte 2.0 (Etalab), also CC BY 4.0. Bundled in `src/data/foods/`, repacked with the values unchanged. Source: "Anses, French Agency for Food, Environmental and Occupational Health & Safety. 2025. Ciqual French food composition table 2025", files of 2025-11-03. |
| [Swiss Food Composition Database 7.1](https://naehrwertdaten.ch/en/downloads/) | Free, also for commercial purposes, subject to acknowledgment of the source: Federal Food Safety and Veterinary Office (FSVO). Bundled in `src/data/foods/`, repacked with the values unchanged. |
| [Bundeslebensmittelschlüssel (BLS) 4.0](https://www.blsdb.de/download) | CC BY 4.0. Max Rubner-Institut (2025), DOI 10.25826/Data20251217-134202-0. Bundled in `src/data/foods/`, repacked with the values unchanged. |
| [Matvaretabellen 2026](https://www.matvaretabellen.no/en/) | CC BY 4.0. Norwegian Food Safety Authority. Bundled in `src/data/foods/`, repacked with the values unchanged. |
| [Livsmedelsverket's food composition database](https://www.livsmedelsverket.se/en/about-us/open-data/food-composition-data/) | CC BY 4.0. The Swedish Food Agency, version of 2026-06-29. Bundled in `src/data/foods/`, repacked with the values unchanged. |
| [Taiwan Food Nutrient Database](https://data.gov.tw/dataset/8543) | [Open Government Data License 1.0](https://data.gov.tw/license). Food and Drug Administration, Ministry of Health and Welfare, 2026, version of 2026-10-05. Bundled in `src/data/foods/`, repacked with the values unchanged, "raw" or "cooked" added to names that lack it. |

Details per source: [docs/guides/data.md](docs/guides/data.md).

## Map

Downloaded once for each place, asked for online only from far away, and named in the corner of the map and in the app under Sources and licences.

| Source | Licence |
|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Database: Open Database License (ODbL) 1.0, © OpenStreetMap contributors. The sample route in `tooling/look/sampleWay.mjs` comes from it too. |
| [OpenMapTiles](https://openmaptiles.org/) | The schema of the map tiles: CC BY 4.0. |
| [OpenFreeMap](https://openfreemap.org) | Serves the tiles, free and without a key. |
| [Mapterhorn](https://mapterhorn.com/attribution) | The height of the ground, from open data of many countries; its page names each with its licence. |

## Third-party software

The typeface is Hanken Grotesk (SIL Open Font License, `src/data/brand/HANKEN-GROTESK-OFL.txt`).

Each file that holds something from another project says so in a note that starts with "Origin:".

| Project | Licence | What stands here |
|---|---|---|
| [Phosphor](https://phosphoricons.com) | MIT | The icons (`src/data/brand/icons/PHOSPHOR-LICENSE`). |
| [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) | MIT | The drawings of foods (`public/foods`, `src/data/brand/icons/FLUENT-EMOJI-LICENSE`). |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker) | GPL-3.0 | Rules it found for ordering foods and judging the data of a product. None of its files was copied. |
| [FitoTrack](https://codeberg.org/jannis/FitoTrack) | GPL-3.0 | Its logo, beside what was imported from it (`public/apps/fitotrack.webp`). |
| openGym | AGPL-3.0 | Parts of the interface. |
| [PGlite](https://pglite.dev) | Apache-2.0 | The layout of the database's files on the phone. |

The app is built on open-source packages (Next.js, React, Drizzle, PGlite, MapLibre GL JS, Capacitor and others),
each under its own licence; the full list is in `package.json` and `mobile/package.json`, and each
package's licence ships with it in `node_modules`.
