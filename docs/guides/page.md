# What a page needs

## What this is

**Source:** `src/page/`

`src/page/` holds what every screen uses and only a page has. Each folder is one system with one way in, and no system
knows a screen.

## The systems

**Source:** `src/page/`

| System | Does | Way in |
| --- | --- | --- |
| `src/page/api/` | asks the engine, keeps answers, knows what a change makes old | `useData`, `useLater`, `ask`, `invalidate`, `useSave`, `useAtOnce` |
| `src/page/address/` | opens a page and reads the address | `openPage`, `goBack`, `usePath`, `useQuery` |
| `src/page/app/` | the person's language, units, look and settings, the toast, the question before what cannot be undone | `useApp`, `usePrefs`, `toast`, `confirm`, `addFood` |
| `src/page/format/` | writes amounts, days, names and lengths of time in the person's way | the `Format` of `useApp` |
| `src/page/gestures/` | the finger: swipes, pages that slide, what is pressed | `spring`, `useSwipeRow`, `usePane`, `openThings` |
| `src/page/native/` | the phone: files, health data, reminders, the widget, sensors | the bridge of `src/page/native/bridge.ts` |
| `src/page/recording/` | where somebody is, and the way that is being recorded | `whereabouts`, `recorder` |
| `src/page/atlas/` | the data of the map: tiles, streets, houses, and the areas kept on the phone | `atlas` |
| `src/page/storage/` | what is remembered on this phone and in no backup | `StoredValue`, `useStoredValue` |
| `src/page/wait/` | the grey shape of a place that waits | `Waits` of `@/components/ui` |

## What the checks hold

**Source:** `tests/plugins/conventions/page.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/page.ts` | `localStorage`, `sessionStorage`, `Capacitor` or `fetch` outside of the system it belongs to |
| `tests/plugins/conventions/clientEdge.ts` | a layout or a page that takes a part without `'use client'` |

## Rules

### 1. One system knows one thing of the browser

**Do:** Reach storage, the phone, the address, the network and the finger only through the folder that is made for it, and extend that folder when it lacks something.
**Why:** A test replaces each of them with one stand-in of `tests/plugins/stubs/`; a call past it had to be replaced by hand in every test.

### 2. What lives longer than a screen is an object with a name

**Do:** Write a class with `now()` and `subscribe`, keep its one object in its file, and read it with `useSyncExternalStore`.
**Why:** A screen is thrown away and drawn again at any time, and a recording has to go on.

### 3. What a change makes old stands in one place

**Do:** Write into `src/page/api/dependsOn.ts` which resources depend on which, and let the screen only name what it changed.
**Why:** A screen that lists what else to ask again forgets the one that was added after it.

### 4. The phone answers through one door

**Do:** Add a call to Android to `src/page/native/`, with the answer of a browser that has no such thing, and a stand-in for tests.
**Why:** Every page also opens in a browser, where nothing of the phone is there.

### 5. What a finger moved goes on as a spring

**Do:** Give what is let go to `src/page/gestures/spring.ts` with the speed of the finger, and let it be caught again; a swipe has a button that does the same.
**Why:** A movement that jumps to its own speed or cannot be stopped feels like a fault, and a swipe alone is found by nobody.

### 6. A press is answered in one place

**Do:** Leave the look of a pressed button, link or row to `src/page/gestures/Press.ts`, and write no `:active`.
**Why:** A thing with a shape, a row across its card and bare words each answer in their own way, and that is decided once.

### 7. The phone shakes for five things

**Do:** Call `haptic` with `done` when something was logged, taken, undone or scanned, `failed` when it was not, `on` and `off` for a switch, `passed` when a swipe is far enough to act, and `step` for a held plus and each day that rolls by; never for pages, tabs, sheets and menus.
**Why:** A phone that shakes at everything says nothing.
