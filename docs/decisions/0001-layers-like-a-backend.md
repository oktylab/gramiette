# 0001. The engine is layered like a backend

**Date:** 2026-12-28
**Status:** Accepted

## Decision

The four folders below these layers, and what replaced the schemas and the provider named here, are in 0002.

The code behind the screens has the layers of the owner's own backend, and calls go one way, down this list.

| Layer | Holds | May call |
| --- | --- | --- |
| entrypoints | the worker, and one thin handler per path: read the input, call one service method, answer | services, schemas |
| services | what the app does, one class per subject, in a folder per feature | repositories, clients, rules, other services through the provider |
| repositories | every query, one class per table or per group of tables always read together | models |
| clients | everything outside the phone: the food databases | schemas |
| rules | pure calculations: energy, nutrients, reference values; no database, no clock, no network | nothing above |
| schemas | the shapes that cross a layer, as zod schemas, and the settings registries | rules |
| models | the tables, one file per subject | nothing |

A service provider builds each service and repository once per request. A method that writes more than one thing opens a
transaction, and inside it uses only the provider it is given there, so that all of it counts or none. It never waits for
the network in there: the phone has one connection to its database, and every other question would wait too.
The screens are a separate side. Each has a feature folder and reaches the engine only through the client.
Every rule here that a machine can check is one.

## Why

One file of tables, one of texts and a few long services were what every change had to touch. With a layer and
a folder per feature, adding one means adding files and one line in the provider, and removing one means
deleting them. Folders per feature alone were the other choice. They were dropped because the owner already
works in these layers every day, and so do the agents who will extend this code.
