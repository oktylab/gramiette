<div align="center">

<img src="data/brand/logo/icon-512.png" width="96" alt="">

# Gramiette

**Find out what your body really burns.**

Gramiette works it out from what you eat and what you weigh, then keeps your plan in step with it.
Free and open source, for Android.

**[Download](https://github.com/oktylab/gramiette/releases/latest)** | [What's new](CHANGELOG.md) | [Privacy](PRIVACY.md)

<img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/1-today.png" width="24%" alt="Today: what you ate and what is left"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/4-progress.png" width="24%" alt="Progress: your weight and where it is heading"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/6-maths.png" width="24%" alt="The math: every step behind your calories"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/3-activity.png" width="24%" alt="Activity: a walk on the map">
<img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/2-add.png" width="24%" alt="Add: search, scan, or take what you ate last"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/7-drink.png" width="24%" alt="Drink: eleven drinks and how much"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/5-plan.png" width="24%" alt="My plan: the goal, the pace and every day"> <img src="mobile/android/app/fastlane/metadata/android/en-US/images/phoneScreenshots/8-technical.png" width="24%" alt="The technical view: a walk played again, with what every sensor said">

</div>

Calorie targets start from a formula for what you burn at rest. Even a good formula is more than 10 percent off for
[at least one person in five](data/wiki/resting-energy/en.md).

Gramiette starts with a formula too, then corrects it with your own data. Log your meals and step on the scale. After
7 logged days and 4 weigh-ins, it compares the two and starts to learn your own number. A weekly check-in tells you if
your calories should change, and you decide.

## What you can do

- **Log a meal** by searching, scanning a barcode or picking one of your own recipes. Seven national food tables come
  with the app, more than 31,000 foods in all, and packaged products come from Open Food Facts.
- **Set a goal weight and a pace,** and see your daily calories and the date you should get there.
- **See what your food is made of:** protein, carbs, fat, fibre, vitamins and minerals, next to how much you need.
- **Record where you go, on foot or by bike,** on a map that works offline once you have downloaded the area. The line
  shows what was estimated, and you can correct it, times included.
- **See what the phone heard on the way,** in the technical view: route, speed, height, satellites, networks, compass, the
  pressure of the air and your steps, on charts that play the way again on the map.
- **Bring your activities along** from FitoTrack or as GPX, and take them out again as GPX. Your own GPX files hold the whole
  activity, every reading of the phone included, and bring it back as it was.
- **Look things up** in a built-in wiki on food, weight and energy, with its sources.

The app is in English and French.

## The research behind it

The energy model is built on published studies:

| Question | Source |
| --- | --- |
| What do you burn at rest? | [Mifflin 1990](https://doi.org/10.1093/ajcn/51.2.241) |
| How much does an active day add? | [Dietary Reference Intakes for Energy 2023](https://doi.org/10.17226/26818) |
| How much energy is in a kilo you lose? | [Hall 2008](https://doi.org/10.1038/sj.ijo.0803720) |
| How far does your burn drop on a diet? | [Hall 2011](https://doi.org/10.1016/S0140-6736(11)60812-X), [Polidori 2016](https://doi.org/10.1002/oby.21653) |
| Is food missing from the log? | [Bajunaid 2025](https://doi.org/10.1038/s43016-024-01089-5) |

The wiki cites more than 300 studies, reviews and guidelines. In the app you can open each step from resting burn to
today's calories and see what it rests on. Some numbers have no study behind them, so we estimated them ourselves.
[The energy guide](docs/guides/energy.md) lists which.

Gramiette is not a medical device and gives no medical advice.

## Your data

Everything you log is stored on your phone. You don't need an account, and there are no ads or trackers. You can
export everything to a file and restore it, or export a part: chosen activities as GPX, or chosen days as CSV.

The app goes online to look up products and to load maps. The [privacy page](PRIVACY.md) lists what is sent and to
whom.

## Install

You need Android 8 or newer, with Android System WebView 117 or newer.

1. Download the APK from the [latest release](https://github.com/oktylab/gramiette/releases/latest).
2. Open it on your phone and allow the install when Android asks.

**Coming from 2.0.2 or before?** Since version 3.0.0 this is a new app for Android. It is installed beside the one you
have, starts empty, and does not open the old one's backups and JSON exports. Your activities can come along as GPX
files. The [changelog](CHANGELOG.md#300) says what to do.

Uninstalling deletes your data, so export everything first.

## Build it yourself

You need Node 22.15 or newer. The APK also needs JDK 17 and the Android SDK.

```sh
git clone https://github.com/oktylab/gramiette
cd gramiette
npm ci
npm run dev    # open it in a browser at http://localhost:3000
npm run apk    # build the Android app
```

[AGENTS.md](AGENTS.md) lists the other commands.

## Licence

[AGPL-3.0-or-later](LICENSE). Food data, maps and other third-party work keep their own licences, listed in
[NOTICE.md](NOTICE.md).
