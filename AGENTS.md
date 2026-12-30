# Gramiette

**After every change to code, before a build, a measurement or the next change: run `npm run check` and fix all it finds.**
A finding of ESLint or of the conventions is as serious as a failing test. It is never "only style", never left for
later, and never switched off to get past it.

| File | Read when |
| --- | --- |
| `docs/guides/setup.md` | Read it first, with the Read tool, before any other tool call, in every session, questions included |
| `docs/guides/shipping.md` | Read it with the Read tool before committing, building the APK, publishing, or calling work done |
| `docs/guides/browser.md` | Read it with the Read tool before opening the app in a browser, to test, measure, film or photograph it. Scripts for that are refused: `node tooling/look/drive.mjs` does it |
| `docs/decisions/` | Read it with the Read tool when the work moves code between layers, adds an outside service or adds a dependency |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
