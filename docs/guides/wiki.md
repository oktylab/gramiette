# Wiki

## Pages

**Source:** `tooling/build/wiki.mjs`, `src/data/wiki/README.md`.

A page is two files in `src/data/wiki/`, `name.en.md` and `name.fr.md`, and its sources are in `src/data/wiki/refs/`.
`node tooling/build/wiki.mjs --check` says what is missing.

## Rules

### 1. Every claim has a source that was opened

**Do:** Cite a source for each number and each claim about the body, with how much of it was read, and add a PDF link only after it answered with a PDF.
**Why:** People change what they eat because of these pages, and a citation nobody opened is how a wrong number spreads.

### 2. Say what is not known

**Do:** Mark an estimate or an assumption of ours as one, in the page and in the settings that use it.
**Why:** Some constants of the energy model rest on our own reasoning, and only that note lets someone question them.

### 3. Both languages are written

**Do:** Write the French page as French, in the same edit as the English one.
**Why:** The app speaks two languages, and a page that lags behind gives half its readers the old rule.

### 4. Pages follow the code

**Do:** Change the page in the same edit as the rule or constant it describes.
**Why:** The page is where a person goes when they do not trust a number.
