# 0002. Contracts, words below every layer, and a scope instead of a provider

**Date:** 2026-12-28
**Status:** Accepted, adds to 0001

## Decision

The layers of 0001 stay. Below them stand four folders that every layer may use, and a type counts as an import.

| Folder | Holds |
| --- | --- |
| core | the few pieces everything stands on: errors and their status, endpoint, scope, base classes |
| domain | the words of the app: closed lists, calendar days, units, nutrient codes, shapes stored as JSON |
| config | every number and default one could want to change |
| contracts | per resource its endpoints: address, input, answer and possible errors, as zod schemas |

Schemas become contracts. An entrypoint is one file per contract, its handlers are typed by it, and the screens ask through
the same contract, so a wrong field does not compile on either side. The table of who may import whom is
`tooling/eslint/layers.mjs`.

A scope makes each service and repository once per request and hands it out by its class: `this.scope.use(ReadingRepository)`
in a field. There is no list of services. In a transaction the callback gets the same service again, bound to the
transaction; a lint rule refuses `this` in there. What must outlive a request (how often an outside service was asked, the
products a search brought) lives in the scope's `shared`.

## Why

The provider and the lists beside it needed a line for every class, and a service did not say what it uses. Types that were
allowed to cross any layer had pulled the database's rows into screens and rules. Answers were described nowhere: the page
kept its own copy of them by hand. The other choice, a framework for dependency injection, was dropped: the scope is forty
lines, and a framework would have to go into the phone.
