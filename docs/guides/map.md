# Map

## What this is

**Source:** `src/map/HeldMap.ts`

The drawing of the map on Activity. Its data (tiles, streets, houses, areas kept on the phone) is `src/page/atlas/`, its
buttons, sheets and cards are `src/features/activity/`, and the numbers of its look stand in `docs/guides/ways.md`.

## What the checks hold

**Source:** `tests/plugins/conventions/map.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/map.ts` | `maplibre-gl` outside of `src/map/`, a way from `src/app/` to it that is loaded with the page, React or a text in `src/map/` |

## Rules

### 1. The map is loaded when it is needed

**Do:** Reach `src/map/` from a screen only through `import()`, and take a type from it with `import type`.
**Why:** The library is larger than all screens together, and one ordinary import loads it before Today is drawn. That happened once without anybody seeing it.

### 2. One map is kept

**Do:** Ask `src/map/HeldMap.ts` for the map, and hand it back when the page goes.
**Why:** A new map takes seconds and a context of the graphics chip, of which a phone gives only a few.

### 3. A screen says what to show and not how

**Do:** Describe the way, the marks, the look and what may be touched in a `MapView` of `src/map/mapView.ts`, and let the drawings follow it.
**Why:** The same view is drawn live, saved, replayed and while it is edited, and a screen that calls the map itself has to be told about each.

### 4. A drawing is a class of one layer

**Do:** Give each layer (houses, lights, the line, the pins, the ground) a class in the folder of its subject that adds, changes and removes its own, and nothing else.
**Why:** The look of the map is changed one layer at a time, and layers that reach into each other cannot be.

### 5. What is calculated is a rule

**Do:** Put a shape, a colour, a length or a place that needs no map into `src/rules/`, and test it there.
**Why:** No test opens the map, so whatever is worked out beside it is tested by nobody.
