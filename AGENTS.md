# Gramiette

| File | Read when |
| --- | --- |
| `docs/guides/setup.md` | Read it first, with the Read tool, before any other tool call, in every session, questions included |
| `docs/guides/shipping.md` | Read it with the Read tool before committing, building the APK, publishing, or calling work done |
| `docs/active/` | Read it with the Read tool when the work continues a plan in progress |
| `docs/decisions/` | Read it with the Read tool when the work touches what the app records or leaves out, the map, how a way is worked out, or the folders of `src/` |

| To | Run |
| --- | --- |
| Install, which also sets the hook of git that runs the check before a commit | `npm ci`, and by itself `npm run prepare` |
| Work on the app in a browser, the engine built again whenever its code changes | `npm run dev` |
| Check everything but the tests before calling a change done: lint, format, types, unused code, conventions, icons, tables, what a start loads, drawn pages | `npm run check` |
| Check one part of it | `npm run check lint`, `npm run check format`, `npm run check types` |
| Check the conventions alone | `npm run conventions` |
| Put a changed file in shape: format, separators, order | `npm run tidy <path>` |
| Run all tests, one file or one folder | `npm test`, `npm test <path>` |
| Run the tests a file can break | `npx vitest related <path> --run --config tooling/settings/vitest.config.ts` |
| See which pages a change altered, and accept it | `npm run draw`, `npm run draw keep` |
| Write again what is made from other files: lists of routes, migrations and wiki pages, icons | `npm run generate` |
| Write the migration of a changed table | `npm run migration <name>` |
| Pack a new edition of a food table (`docs/guides/data.md`) | `npm run foods <table> <date> <download>` |
| Put a new drawing into the library of emoji (`data/emoji/README.md`) | `npm run emoji <name> <drawing.svg> <theme.css>` |
| Build the site and the engine | `npm run build` |
| Open the built site as the phone does | `npm run serve` |
| Build the Android app (`docs/guides/shipping.md`) | `npm run apk` |

## Messages to another agent

**Copy the owner's words into the message and send them as they are.** Add only the paths of files they sent and limits they set themselves. Leave out everything of yours: what you think they mean, how to solve it, when it is done. The agent that gets the message has read the code and decides that. Tell your own opinion to the owner instead.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
