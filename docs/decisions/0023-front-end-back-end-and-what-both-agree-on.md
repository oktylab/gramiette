# 0023. Front end, back end and what both agree on

**Date:** 2026-12-30

**Status:** Accepted

## Decision

`src/` has four folders: `src/app/` holds the addresses, `src/frontend/` what is seen and touched, `src/backend/` what keeps and answers, in the layers of the owner's own backend, and `src/shared/` what neither side may change alone. Each feature of the front end has the same folders inside, and the back end is split by the same subjects. Services and repositories are made once for each request by a scope that hands them out by their class. It stays one package, and a server or an app for another phone gets an entry point beside the worker when there is one.

## Why

There were seventeen folders side by side and none said on which side it runs, so the owner looked for the hooks, the schemas and the configs and found no folder with these names. Folders for each feature alone were refused because the owner, and the agents who extend this code, work in these layers every day. A package for each side pays when several programs are released, and there is one; the four folders are the lines along which they would be cut. A framework for dependency injection was refused because the scope is forty lines and a framework would have to go into the phone.
