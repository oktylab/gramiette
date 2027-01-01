# Wiki format

One folder per subject, named by its slug, with the page in each language: `<slug>/en.md` and `<slug>/fr.md` (same structure, same citations). Shown in the app under You, Wiki.

    ---
    title: Why the scale lies in the first weeks
    summary: Water moves faster than fat. What to look at instead.
    group: energy | food | micros | supplements | body | app
    icon: drop
    order: 20
    updated: 2026-12-27
    ---

Body: Markdown with `##` headings, short paragraphs (2 to 4 sentences), lists, tables (at most 4 columns, must fit a phone), and nothing else: no HTML, no images.
- Start with **In short**: 2 to 4 bullets a tired person can act on.
- Then how it works, what the evidence says (with sizes and uncertainty), who it does not fit, what Gramiette does with it (heading `## In Gramiette`).
- 400 to 900 words. Plain words. No em dashes, no hype, no "studies show" without a citation.
- Cite as `[@helms2014]`; the key must exist in a file under `refs/`. Every factual number needs one.
- Link to other pages as `[text](wiki:slug)`.

`refs/<area>.json`: `{ "helms2014": { "authors": "Helms ER, Zinn C, Rowlands DS, Brown SR", "title": "…", "journal": "…", "year": 2014, "doi": "…", "pmid": "…", "pmcid": "PMC… or null", "url": "https://doi.org/…", "pdf": "direct free PDF link or null", "type": "systematic review | meta-analysis | RCT | cohort | model | guideline | position stand | …", "read": "full | abstract", "finding": "one sentence with the numbers" } }`
