# Emoji

Google's emoji as SVG, with some of ours beside them. Their colours come from one theme. The 2,040 other skins of people and hands are left out, because the app uses none of them. The app takes from here only what it shows: `tooling/emoji/config/emojis.ts` names which.

- `index.json`: every emoji with its `file`, whether it is `moving`, its other `words`, its `code` in Unicode, `seconds`, `bytes`, `rest`, the share of the film at which the picture is whole (0 if it is not there), and `jumps`, if the end of the film does not join its beginning: such a one stands still in the app.
- `theme.css`: the colours, and how all of them move and stand still.
- `originals/`: the drawings by Google that ours have replaced.
- `licences/`: whose they are, and `credit.txt` with what has to be said wherever they are shown.

## What is Google's and what is ours

- **Google's:** the moving ones are "Noto Animated Emoji" (CC BY 4.0, asked on 31 December 2026), the others "Noto Emoji" (Apache 2.0, as of 15 December 2026, `3f09871`).
- **Changed in all of Google's films:** turned from Lottie into SVG that moves by CSS, and their colours into tones of the theme.
- **`"ours": "changed"`:** Google's drawing, moved by us. `original` is the drawing it replaced; `from` names the drawing when a second emoji was made from the same one.
- **`"ours": "added"`:** drawn and moved by us.

## Put one in, or in the place of another

`npm run emoji <name> <drawing.svg> <its theme.css>` keeps the index, the theme and the originals right, and the app shows the new drawing at its next build. A name that is not there yet needs one more word: the emoji it is drawn from, or its folder.

Every film begins and ends at its rest. Never switch one off with `animation: none`: Google's fall apart without their film.
