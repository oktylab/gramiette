# Data

## The food tables

**Source:** `src/shared/config/foods/`, `src/backend/config/foods/`, `data/foods/`

- Whose each table is, its licence and its version stand in `NOTICE.md`. TBCA (Brazil) forbids copies, INDB (India) states no licence, and Fineli (Finland, https://fineli.fi/fineli/en/avoin-data) and Frida (Denmark, https://fcdb.fooddata.dk) could not be read by a program; a person can read their terms there.
- Four of the seven are off at first: their names are in English but not in French, or short, and they mostly hold the same everyday foods again. A table that is off is hidden from the search and nothing else: what was logged or starred keeps its food.
- Among equally good names the table with the most values and names people write themselves comes first, and for French the two with French names.
- The first start unpacks a database that already holds the tables that are on. Every table also travels as a file with a version made from its content, and each start brings what is on up to date in small steps, beside the person's work; a table counts as here after its last step, so it can be cut off anywhere.
- A record keeps its id, so favourites, recipes and entries stay with it. A food the new version lacks goes, and a product a search brought goes after 30 days, unless something of the person's points to it.

## A new version of a table

**Source:** `tooling/foods/`, `tooling/build/`

| To | Run |
| --- | --- |
| Pack the JSON downloads of https://fdc.nal.usda.gov/download-datasets (USDA) | `npm run foods <usda-foundation, usda-sr-legacy or usda-survey> <date> <file>` |
| Pack Ciqual, whose files Anses keeps at https://doi.org/10.5281/zenodo.17550133 | `npm run foods ciqual <date> <folder with the XML files>` |
| Pack Switzerland, Germany, Norway, Sweden and Taiwan; Sweden has no file, its interface gives one food at a time | `npm run foods <swiss, bls, norway, sweden or tfda> <date> <download>` |
| Give every food its icon again, after a change of the words that decide | `npm run generate` |
| Build the tables into the app | `npm run build seed` |

Between packing and building, change the date in `src/backend/config/foods/licenses.ts`, in `NOTICE.md` and in the table's columns in `tooling/foods/config/`, which also has to say where a new group of foods belongs. An icon set by hand is refused by the check, so correct the words in `src/shared/config/foods/foodWords.json` instead.

## What the publishers mean

**Source:** `tooling/foods/`

- **USDA:** the key is the NDB number, because an FDC ID changes "each time the data in a food record changes" (http://fdc.nal.usda.gov/help/); survey foods have none, so theirs is the FDC ID, and they stand on no shelf. Foundation Foods and SR Legacy share NDB numbers, and Foundation Foods win. Energy prefers nutrient 1008, then the Atwater values. A density comes only from a measured volume ("1 cup = 244 g").
- **Ciqual:** the documentation in the record (page 4) allows use under the Open License if the source and the date of the version are named. The key is `alim_code`, "usually the same" in both the 2020 and the 2025 tables (page 14), so an update has to compare the names too. A food without an energy value is left out.
- "traces" is 0 with the flag `trace`; "< 0.5" is unknown with the flag `below_limit`, and "-" is unknown.
- Swiss drinks have a density. The other tables state none, so their drinks are logged in grams.

## Open Food Facts

**Source:** `src/backend/config/foods/providers.ts`, `src/backend/clients/openFoodFacts/`

- What is typed goes only to their newer search, ten requests a minute; the old one says "don't use it for a search-as-you-type feature, you would be blocked very quickly" (https://openfoodfacts.github.io/openfoodfacts-server/api/, read on 2026-12-28). A barcode may be asked fifteen times a minute. A service that failed is left alone for a while, because its outages last hours. Switched off, no search asks it; a scan still does.
- A hundred products are asked for, 70 KB, because the first page alone is full of copies nobody filled in, and the best 25 shown: values that can be true first, then the person's country, then their order joined with how often a product is scanned.
- The flag of a product is where it is sold: the person's country first, then the only one, then of several the one its barcode is from, else a globe. The barcode alone is no answer: a yoghurt sold only in Algeria has an American one.
- A barcode is asked in the format that keeps the values "as sold" apart from those of the prepared dish. Only label values are taken, never their own estimates; of two label sets that disagree, the one whose energy fits its protein, carbohydrate and fat. A food with prepared values alone gets the flag `prepared`, and energy from kJ or sodium from salt the flag `derived`.
- ODbL asks for attribution, shown on every product, and that a derived database given to the public is shared under ODbL. Photos are CC BY-SA and load from their servers, with the licence beside them.

## Reference values

**Source:** `src/shared/config/nutrients/`, `src/shared/config/settings/needs.ts`

- A need comes from the EU or the US table, as the person chose, for their age, sex and life stage; for thiamin, niacin and omega-3 ALA in the EU table it goes with the energy they burn.
- Limits that were set for tablets alone are left out, because a plate cannot be held against them: magnesium, folic acid, niacin and vitamin A as retinol, and in the US table vitamin E.

## Rules

### 1. Where a record came from stays with it

**Do:** Keep the source, its number there, its licence and its attribution with every record, show them on the product, and never merge two records because their names look alike.
**Why:** ODbL and CC BY-SA ask for it, and a wrong value can only be traced to where it was read.

### 2. Unknown is not zero

**Do:** Leave out a value the source does not state, and flag one that was worked out.
**Why:** A missing iron value counted as zero tells someone they lack iron.

### 3. No code or data under terms that do not fit

**Do:** Check a licence before taking data, name what is taken in `NOTICE.md`, and rewrite an idea from another app instead of copying its code.
**Why:** Some of the apps this one learned from forbid commercial use, which the AGPL does not allow to pass on.

### 4. Every claim of the wiki has a source that was opened

**Do:** Cite a source for each number and each claim about the body as `data/wiki/README.md` says, with how much of it was read, add a PDF link only after it answered with a PDF, mark an estimate of ours as one, and see what a page lacks with `npm run conventions`.
**Why:** People change what they eat because of these pages, and a citation nobody opened is how a wrong number spreads.

### 5. A page of the wiki follows the code, in both languages

**Do:** Change the page in the same edit as the rule or number it describes, and write the French page as French with it.
**Why:** The page is where a person goes when they do not trust a number, and one that lags behind gives half its readers the old rule.
