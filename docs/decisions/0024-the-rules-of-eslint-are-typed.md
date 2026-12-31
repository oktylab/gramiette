# 0024. The rules of ESLint are typed

**Date:** 2026-12-30
**Status:** Accepted

## Decision

`@typescript-eslint/utils` is a dependency for development, in the version `typescript-eslint` brings with it. The rules in
`tooling/eslint/rules/` take the types of the syntax tree from it. ESLint loads them through `tsx`.

Node 22.15 is the oldest that runs the tooling.

## Why

The rules were the only code without types, and they judge all the rest: a word wrong in the name of a node finds nothing
and says nothing. The package was installed before, and nothing new is downloaded.

ESLint reads its own configuration in TypeScript only with another package. `tsx` was
there, and starting through it takes a tenth of a second more.

Vitest asks for Node 22.12 already, and the hook that stands in for the picture of Next came with 22.15.
