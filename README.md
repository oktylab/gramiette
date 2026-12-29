<div align="center">

<img src="src/data/brand/logo/portion-icon-512.png" width="96" alt="">

# Portion

**The nutrition diary that checks its own maths against your body.**
Free, open source, and everything stays on your phone.

[![Release](https://img.shields.io/github/v/release/oktylab/portion?label=release&color=black)](https://github.com/oktylab/portion/releases/latest)
[![Licence](https://img.shields.io/badge/licence-AGPL--3.0-black)](LICENSE)
![Android 8+](https://img.shields.io/badge/Android-8%2B-black)

**[Download the APK](https://github.com/oktylab/portion/releases/latest)** · [Changelog](docs/changelog.md) · [Privacy](docs/privacy.md)

</div>

## Why Portion

A calorie formula only guesses what you burn, and it can be off by hundreds of calories a day. Many apps stop at that
guess. **Portion checks it against you.** It compares what you ate with what the scale did, day by day, allows for water
weight, corrects your burn, and tells you how sure it is.

The maths comes from published research, not from a rule of thumb like "7,700 kcal is a kilo":

| What Portion accounts for | Based on |
| --- | --- |
| What you burn at rest | [Mifflin 1990](https://doi.org/10.1093/ajcn/51.2.241), and other equations to choose from |
| How active your days are | [Dietary Reference Intakes for Energy 2023](https://doi.org/10.17226/26818) |
| A kilo lost is part fat, part lean, and the two hold different energy | [Hall 2008](https://doi.org/10.1038/sj.ijo.0803720) |
| Your burn drops when you eat less and weigh less | [Hall 2011](https://doi.org/10.1016/S0140-6736(11)60812-X), [Polidori 2016](https://doi.org/10.1002/oby.21653) |
| Food logs that cannot be complete | [Bajunaid 2025](https://doi.org/10.1038/s43016-024-01089-5) |

The app has a wiki with **318 sources**, and says how much of each one was read. Where no study gives a number, Portion
uses its own estimate and says so.

| Today | Add | Activity |
| :-: | :-: | :-: |
| <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/1-today.png" width="250" alt="Today"> | <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/2-add.png" width="250" alt="Add"> | <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/3-activity.png" width="250" alt="Activity"> |

| Progress | My plan | The maths |
| :-: | :-: | :-: |
| <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/4-progress.png" width="250" alt="Progress"> | <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/5-plan.png" width="250" alt="My plan"> | <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/6-maths.png" width="250" alt="The maths"> |

Everything stays on the phone. No account, no server, no ads, no tracking.

## What it does

- **Log fast.** Search, scan a barcode, copy a meal, save your own foods and recipes. Swipe a row to log or delete it, and take anything back with Undo.
- **Foods from good sources.** Seven national food tables with 31,600 foods are on the phone, each with its own
  switch: USDA, Ciqual (France), the Swiss table, BLS (Germany), Matvaretabellen (Norway), Livsmedelsverket (Sweden)
  and Taiwan's. Packaged foods come from Open Food Facts when you search or scan.
- **More than calories.** Protein, carbs, fat, fibre, vitamins and minerals, compared with published reference values.
  Where a label leaves a nutrient out, the total says "at least".
- **Targets that learn.** A check-in compares what you logged with what the scale did, says how sure it is, and
  proposes new calories. Nothing changes until you accept.
- **Water is not fat.** Salt, training or a cycle move the scale. Portion says how much of a change it
  can be sure of.
- **What you do, too.** Walks, runs and rides on a map with houses and hills, the gym with its sets, push-ups, lengths in a
  pool. It goes on with the screen off, and never adds to your food for the day.
- **Drinks and reminders.**
- **A wiki inside the app,** 38 pages in English and French, each claim with its source.
- **The whole sum, open.** Every step from resting energy to grams, with its formula, its studies and what you can change.
- **Yours to change.** Meals, the numbers of the day, each weekday, and the choices studies leave open.
- **Your data is a file.** Backup, restore, and export to JSON or CSV.

English and French. Android 8 or newer, with Android System WebView 117 or newer (it updates through the Play Store).

## Install

Download the APK from [the latest release](https://github.com/oktylab/portion/releases/latest), open it on the phone, and allow installing from that source when
Android asks. The first start unpacks the food database; after that it needs no connection.

A newer version installs over the old one and keeps the diary. Uninstalling deletes it, so make a backup first:
You, Backup and data.

## How the numbers are worked out

The first estimate is resting energy times your activity. After 7 logged days and 4 weigh-ins, your own data starts to
correct it, only as far as that data supports. [The energy guide](docs/guides/energy.md) has every step, with what is
measured and what is our own estimate. The [list of sources](src/data/wiki/refs) is in the repository too.

Portion is not a medical device and gives no medical advice.

## Privacy

The app contacts the internet for food you search, scan or open and the pictures of products in your lists and on Today
(Open Food Facts, whose search you can switch off), and for the maps you download and the view of the world from far away (OpenFreeMap and Mapterhorn).
[The privacy page](docs/privacy.md) lists each case and what is sent.

## Build it

Node 20.9 or newer, and for the APK a JDK 17 and the Android SDK.

```sh
npm ci
npm run dev        # the app in a browser, http://localhost:3000
npm test           # every test, on a real Postgres in memory
npm run build      # the finished app in .build/app/
npm run apk        # the APK; mobile/scripts/build-apk.sh says what it needs
```

## How it is built

The screens are a static Next.js site. What would be the server runs in a Web Worker inside the page, with a real
Postgres (PGlite) in the phone's private storage. Capacitor makes both an Android app, and a few native plugins add the
scanner, Health Connect, reminders, vibration and the back gesture.

| Read | For |
| --- | --- |
| [docs/guides/setup.md](docs/guides/setup.md) | commands and ground rules, first |
| [docs/guides/files.md](docs/guides/files.md) | where a file goes, what it is called, and what it may import |
| [docs/guides/engine.md](docs/guides/engine.md) | how it runs without a server |
| [docs/guides/energy.md](docs/guides/energy.md) | the energy model, and how to check a change to it |
| [docs/guides/screens.md](docs/guides/screens.md) | how screens look, move and talk |
| [docs/guides/tests.md](docs/guides/tests.md) | what is tested, and how |
| [docs/guides/data.md](docs/guides/data.md) | the food data and its licences |

[AGENTS.md](AGENTS.md) is the way in for coding agents.

## Licence

Portion is free software under the [AGPL-3.0-or-later](LICENSE). The food data keeps its own licences: Open Food Facts (ODbL), USDA FoodData Central (public domain) and Anses-Ciqual (Licence Ouverte 2.0). [NOTICE.md](NOTICE.md) has the full list.
