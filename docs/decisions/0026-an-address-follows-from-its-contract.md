# 0026. An address follows from its contract

**Date:** 2026-12-30
**Status:** Accepted

## Decision

Each contract of `src/shared/schemas/` is one resource, and every address in it begins with its name. The method and the
word at the end give the name of the endpoint, so either can be told from the other. Rule 15 of `docs/guides/backend.md`
has the pattern, and `tests/plugins/conventions/addresses.ts` holds it.

- What is done stays a verb behind a POST, as `finish`, `copy` or `pack`. Nothing was cut into fields to be changed one by one.
- PUT, PATCH and DELETE never have a word behind them.
- `add` alone answers 201. An action answers 200, also when it makes something.
- Restoring a backup of before has a contract like the rest, but the worker answers it before the router, because it needs the files of the database and has to work when that does not open.

## Why

The addresses had grown with the screens. `/foods` was shared by five contracts, `/me` by four and `/analytics` by three,
and what a change made old was found by the start of a path, so it depended on who else had moved in there. Those
dependents are now written down by contract.

Addresses built from the names in the code at run time were refused: a search for an address would find nothing, and a
new name would change an address unseen. One address for everything with the name of the endpoint in the body was refused
too, because the cache of the front end keeps answers by their address.

Verbs as fields of a thing, a PATCH with `finished: true`, would hide that a way is worked out when it ends. The worker
is the only server there is, so no old address is answered.
