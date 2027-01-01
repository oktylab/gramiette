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
| [USDA FoodData Central](https://fdc.nal.usda.gov): Foundation Foods, SR Legacy, FNDDS | Public domain (CC0 1.0). Bundled in `data/foods/`. |
| [Anses-Ciqual 2025](https://doi.org/10.5281/zenodo.17550133) | Licence Ouverte 2.0 (Etalab), also CC BY 4.0. Bundled in `data/foods/`, repacked with the values unchanged. Source: "Anses, French Agency for Food, Environmental and Occupational Health & Safety. 2025. Ciqual French food composition table 2025", files of 2025-11-03. |
| [Swiss Food Composition Database 7.1](https://naehrwertdaten.ch/en/downloads/) | Free, also for commercial purposes, subject to acknowledgment of the source: Federal Food Safety and Veterinary Office (FSVO). Bundled in `data/foods/`, repacked with the values unchanged. |
| [Bundeslebensmittelschlüssel (BLS) 4.0](https://www.blsdb.de/download) | CC BY 4.0. Max Rubner-Institut (2025), DOI 10.25826/Data20251217-134202-0. Bundled in `data/foods/`, repacked with the values unchanged. |
| [Matvaretabellen 2026](https://www.matvaretabellen.no/en/) | CC BY 4.0. Norwegian Food Safety Authority. Bundled in `data/foods/`, repacked with the values unchanged. |
| [Livsmedelsverket's food composition database](https://www.livsmedelsverket.se/en/about-us/open-data/food-composition-data/) | CC BY 4.0. The Swedish Food Agency, version of 2026-06-29. Bundled in `data/foods/`, repacked with the values unchanged. |
| [Taiwan Food Nutrient Database](https://data.gov.tw/dataset/8543) | [Open Government Data License 1.0](https://data.gov.tw/license). Food and Drug Administration, Ministry of Health and Welfare, 2026, version of 2026-10-05. Bundled in `data/foods/`, repacked with the values unchanged, "raw" or "cooked" added to names that lack it. |

Details per source: [docs/guides/data.md](docs/guides/data.md).

## Map

Downloaded once for each place, asked for online only from far away, and named in the corner of the map and in the app under Sources and licences.

| Source | Licence |
|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Database: Open Database License (ODbL) 1.0, © OpenStreetMap contributors. The sample route in `tooling/draw/config/sampleWay.ts` comes from it too, and so do the streets and houses of eight towns in `data/map/places.json`, simplified. |
| [OpenMapTiles](https://openmaptiles.org/) | The schema of the map tiles: CC BY 4.0. |
| [OpenFreeMap](https://openfreemap.org) | Serves the tiles, free and without a key. |
| [Mapterhorn](https://mapterhorn.com/attribution) | The height of the ground, from open data of many countries; its page names each with its licence. The heights of eleven lands in `data/map/places.json` come from it too, made coarser. |

## Third-party software

The typeface is Hanken Grotesk (SIL Open Font License, `data/brand/HANKEN-GROTESK-OFL.txt`).

What another project gave is named here with its files, and a check fails when one of them is gone.

| Project | Licence | What stands here | Files |
|---|---|---|---|
| [Phosphor](https://phosphoricons.com), Copyright (c) 2023 Phosphor Icons | MIT, `data/brand/icons/PHOSPHOR-LICENSE` | The shapes of all icons, in the app, its widget and its scanner. | `src/frontend/components/ui/icon/UiIcon.tsx`, `src/frontend/config/look/icons.gen.ts`, `mobile/android/app/src/main/res/drawable/scan_*.xml`, `mobile/android/app/src/main/res/drawable/widget_*.xml` |
| [Noto Emoji](https://github.com/googlefonts/noto-emoji), Copyright 2013 Google, Inc. | Apache-2.0, `data/emoji/licences/noto-emoji-drawings.txt` | The drawings of foods and of a few other things. We gave some of them a movement of our own; `data/emoji/README.md` says which. | `data/emoji`, `tooling/emoji/config/emojis.ts` |
| [Noto Animated Emoji](https://googlefonts.github.io/noto-emoji-animation/), by Google | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | The moving ones, changed: turned from Lottie into SVG that moves by CSS, their colours into tones of one theme, and still pictures taken from them. | `data/emoji`, `tooling/emoji/config/emojis.ts` |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker) | GPL-3.0 | Rules it found, none of its files: weighing a product by how often it was scanned (its products_repository.dart), taking the food with the shortest description of a family as the everyday one, reading the last figure of a serving (its meal_entity.dart), three rules about the parts of a nutrient (its meal_nutriments_entity.dart), and dropping products nobody used. | `src/backend/utils/foods/bestProducts.ts`, `src/backend/utils/foods/rankFoods.ts`, `src/backend/utils/nutrients/plausible.ts`, `src/backend/services/foods/CatalogueService.ts`, `src/frontend/utils/foods/foodPortions.ts` |
| [FitoTrack](https://codeberg.org/jannis/FitoTrack), Copyright (C) 2026 Jannis Scheibe | GPL-3.0 | Its logo, beside what was imported from it. | `public/apps/fitotrack.webp`, `src/frontend/components/ui/icon/UiAppLogo.tsx` |
| openGym | AGPL-3.0 | Text size and motion (its lib/display-prefs.js), how pages move, the swipe from the edge (its lib/edge-swipe-back.js), and the idea and the limits of a row that is swiped (its use-swipe-row.js). | `src/frontend/services/look/lookDisplay.ts`, `src/frontend/features/shell/services/ShellPageLayers.ts`, `src/frontend/features/shell/utils/shellBackSwipe.ts`, `src/frontend/utils/gestures/gestureRowSwipe.ts` |
| [PGlite](https://pglite.dev) | Apache-2.0 | The layout of the list of the database's files on the phone (its fs/opfs-ahp.ts). | `src/backend/database/phone/databaseList.ts` |

The app is built on open-source packages (Next.js, React, Drizzle, PGlite, MapLibre GL JS, Capacitor and others),
each under its own licence; the full list is in `package.json` and `mobile/package.json`, and each
package's licence ships with it in `node_modules`.
