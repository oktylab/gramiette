# Data

## Records

**Source:** `src/config/foodSources.ts`, `src/config/licenses.ts`, `src/data/foods/`

Every catalogue record keeps where it comes from: source, number there, licence, attribution, address, image
licence, import time and quality flags (`no_nutrition_data`, `per_serving_only`, `energy_inconsistent`).
Records are never merged because their names look alike. A record is known by its source and its number there, unique
in the table, and an import stops when two records of one file have the same number.

| Source | Use | Licence | In this repository |
| --- | --- | --- | --- |
| USDA FoodData Central | generic foods, detailed nutrients | public domain, CC0 1.0 | Foundation Foods 2026-04, SR Legacy 2018-04, FNDDS 2021-2023 (`src/data/foods/`) |
| Anses-Ciqual | generic foods, names in French and English | Licence Ouverte 2.0 (Etalab), CC BY 4.0 | table of 2025-11-03 (`src/data/foods/`) |
| Swiss Food Composition Database | generic foods, names in French and English | free use, source named | 7.1 of 2026-07-01 (`src/data/foods/`) |
| BLS (Germany) | generic foods, English names | CC BY 4.0 | 4.0 (`src/data/foods/`) |
| Matvaretabellen (Norway) | generic foods, English names | CC BY 4.0 | 2026 (`src/data/foods/`) |
| Livsmedelsverket (Sweden) | generic foods, English names | CC BY 4.0 | 2026-06-29 (`src/data/foods/`) |
| Taiwan Food Nutrient Database | generic foods, English names | Open Government Data License 1.0 | 2026-10-05 (`src/data/foods/`) |
| Open Food Facts | packaged foods, barcodes | data ODbL 1.0, images CC BY-SA 3.0 | test answers only |

The person switches each one on or off, and four of the seven tables are off at first: their names are in English but not in French, and they mostly hold
the same everyday foods again. Among equally good names the table with the most values and names people write themselves comes
first, and for French the two with French names. A table that
is off is hidden from the search and nothing else: what was logged or starred keeps its food.

Looked at and left out: TBCA (Brazil) forbids copies, INDB (India) states no licence, and Fineli (Finland,
https://fineli.fi/fineli/en/avoin-data) and Frida (Denmark, https://fcdb.fooddata.dk) could not be read by a program;
a person can read their terms there.

## A new version of a table

**Source:** `tooling/build/seed.ts`, `tooling/build/foodIcons.ts`, `src/data/reference/food-words.json`

- The first start unpacks a database that already holds the tables that are on. Every table also travels as a file with a
  version, made from its content. After each start the app compares the versions and brings what is on up to date in small
  steps, beside the person's work. It can be cut off anywhere: a table counts as here after its last step, and until then
  it is gone through again.
- A record keeps its id, so favourites, recipes and entries stay with it, and an entry keeps the numbers of its day. A food
  the new version lacks goes, unless something of the person's points to it.
- To bring a new version: pack the publisher's files with the script of its section below,
  give its foods their icons with
  `npx tsx tooling/build/foodIcons.ts` (a food without one stops the build),
  change the date in `src/config/licenses.ts`, in `NOTICE.md` and in the table's reader in `src/clients/foodTables/`, and run
  `node tooling/build/build.mjs seed`. A group of foods the table did not have before stops the build until its reader says
  where it belongs.
- The words that decide an icon are in `src/data/reference/food-words.json`. After a change there, `--again` gives every food its
  icon anew. One set by hand in a table is lost by that, so correct the words instead.
- A product that a search brought goes after 30 days when nothing of the person's points to it.

## USDA FoodData Central

**Source:** `tooling/build/fdc.py`, `src/clients/foodTables/usda.ts`

- `python3 -I tooling/build/fdc.py` packs the JSON downloads of https://fdc.nal.usda.gov/download-datasets for `src/data/foods/`.
- Nutrient ids are mapped in `src/clients/foodTables/usda.ts`. Energy prefers 1008, then the Atwater values.
  Densities come only from measured volume portions ("1 cup = 244 g").
- The key of a food is its NDB number, not its FDC ID. USDA's help page (http://fdc.nal.usda.gov/help/) says "Each
  time the data in a food record changes, that food item receives a new FDC_ID number", while the NDB number "will
  remain the same". The FDC ID is in the link to the record. Survey foods have no NDB number: their key is `fdc` and
  the FDC ID, so it changes with the record.
- Foundation Foods and SR Legacy share NDB numbers. Foundation Foods win, whichever was imported first.
- Survey foods have no group, so they are on no shelf.

## Switzerland, Germany, Norway, Sweden, Taiwan

**Source:** `tooling/build/tables.py`, `src/clients/foodTables/`

- `python3 -I tooling/build/tables.py` packs them, a reader for each in `src/clients/foodTables/` maps its columns. The keys are
  the publishers' own food numbers.
- "<0.5" is unknown with the flag `below_limit`, as in Ciqual. Swiss drinks have a density and are stored with it; the other
  tables state none, so their drinks are logged in grams.
- The Swedish table has no file to download: its programming interface gives one food at a time.
- Taiwan's names are often short in English ("Apple"), so the table starts switched off.

## Anses-Ciqual

**Source:** `tooling/build/ciqual.py`, `src/clients/foodTables/ciqual.ts`

- The files are at https://doi.org/10.5281/zenodo.17550133, put there by Anses. The record states both
  licences. The documentation in it (page 4) says: "Data may be used under the terms and conditions of the
  Open License", if the source ("Anses. 2025. Ciqual French food composition table") and the date of the
  version are named and the sense is not changed.
- `python3 -I tooling/build/ciqual.py <folder with the XML files> src/data/foods/ciqual-<date>.json.gz` packs the components the
  app knows. `src/clients/foodTables/ciqual.ts` maps them. With a new version, change the date there and in
  `src/config/licenses.ts` and `NOTICE.md`.
- "traces" is stored as 0 with the flag `trace`. "< 0.5" is stored as unknown with the flag `below_limit`, and
  "-" as unknown. Foods without an energy value are left out.
- The key of a food is its code (`alim_code`). The documentation (page 14) says: "This code is usually the same in both
  the Anses-Ciqual 2020 and Anses-Ciqual 2025 tables." Usually is not always, so a catalogue update has to compare
  the names too.
- The table has no portions and no densities, so these foods are logged in grams.

## Open Food Facts

**Source:** `src/config/providers.ts`, `src/clients/openFoodFacts/`

- Asked when the person scans a barcode the phone does not know, opens a product, or types in the food search. Switched off,
  no search asks it; a scan still does. Requests say which app they come from (`src/config/app.ts`) and nothing about the person.
- What is typed goes only to their newer search, one request per search, ten a minute; the old one forbids searching while
  typing: "don't use it for a search-as-you-type feature, you would be blocked very quickly", read on 2026-12-28 at
  https://openfoodfacts.github.io/openfoodfacts-server/api/. A barcode may be asked fifteen times a minute.
- A service that failed is left alone for a while, because its outages last hours and each question to it costs a wait.
- A hundred products are asked for, 70 KB, because the first page alone is full of copies nobody filled in, and the best 25 shown: values that can be true first, then the person's country, then
  their order joined with how often a product is scanned.
- A product shows the flag of where it is sold, as Open Food Facts has it: the person's own country first, then the only one, then
  of several the one its barcode is from, else a globe. The barcode alone is no answer: a yoghurt sold only in Algeria has
  an American one.
- ODbL asks for attribution, shown on every product, and that a derived database *given to the public* is
  shared under ODbL. Product photos are CC BY-SA and load from their servers, with the licence next to them.
- A barcode is asked in the newer format (api/v3.5), which keeps the values "as sold" apart from those of the
  prepared drink or dish. Label values only, never Open Food Facts' own estimates. When two label sets disagree,
  the one whose energy fits its own protein, carbohydrate and fat is taken. A food that only has prepared values
  gets the flag `prepared`, and the food sheet says so.
- Values per 100 g are used. Liquids are told by the package unit and stored per 100 ml. Energy worked out
  from kJ and sodium worked out from salt are flagged `derived`.

## Reference values

**Source:** `src/domain/references.ts`, `src/config/settings/needs.ts`

- What a person needs of a nutrient comes from the EU or the US table, as they chose, for their age, sex and life
  stage. A number they set themselves wins. The Nutrients page and the sheet of a food ask the same function.
- For thiamin, niacin and omega-3 ALA in the EU table the need goes with the energy they burn.
- The app counts food only. So the limits that were set for tablets alone are not in the tables: magnesium, folic acid,
  niacin and vitamin A as retinol, and in the US table vitamin E. A plate cannot be held against them.

## What the checks hold

**Source:** `tests/plugins/conventions/origins.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/origins.ts` | code or data of others without its row in `NOTICE.md`: whose it is, its licence, and the files that hold it |

## Rules

### 1. Where a record came from stays with it

**Do:** Store the source, its number there, its licence and its attribution with every record, and show them on the product.
**Why:** ODbL and CC BY-SA ask for it, and a wrong value can only be traced to where it was read.

### 2. Unknown is not zero

**Do:** Leave out a value the source does not state, and flag one that was worked out.
**Why:** A missing iron value counted as zero tells someone they lack iron.

### 3. No code or data under another licence's terms

**Do:** Check a licence before taking data, and rewrite an idea from another app instead of copying its code.
**Why:** Some of the apps this one learned from forbid commercial use, which the AGPL does not allow to pass on.
