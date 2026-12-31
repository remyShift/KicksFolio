# Architecture of the server

The same as the [app](../ARCHITECTURE.md): one folder per business context, and one per user intent inside it. Changing the database, the source of sneakers or the host means writing an adapter: the rules do not move.

## Structure

```
server/src/
├── modules/<context>/
│   ├── domain/              Rules and ports, plain functions
│   ├── features/<slice>/    One user intent: use case, `route.ts`, tests
│   ├── infra/               Adapters, tables (`schema.ts`), and what reads their rows
│   └── index.ts             The only door into the context
├── composition/             Chooses the adapters and gives them to the contexts
├── http/                    Express, validation, and errors turned into statuses
├── database/                Connection and list of the tables
├── files/, email/, github/  Adapters that several contexts use
└── kernel/                  What every domain needs, such as `BusinessError`
```

A folder is created with the first file that needs it.

## Import rules

`pnpm run lint`, at the root, checks them (`lint/server-boundaries.js`), with the [craft rules](../ARCHITECTURE.md#craft-rules).

- `domain/` and `kernel/` import no package. A domain imports only itself, the kernel, and the `domain/` and `kernel/` of the app.
- A use case imports no package, no adapter and nothing from `http/`: it receives ports. `route.ts` reads the request, calls it and answers, with the HTML of `page.ts` when it is for a browser.
- Only `infra/` and `database/` import Drizzle or `pg`. Only `http/` and `create-app.ts` import Express.
- Only `modules/account/infra/better-auth/` imports Better Auth. Its tables are there too, and only `database/` lists them: the rest reads `users` and `profiles`.
- Only `composition/` and `main.ts` import `infra/`. An adapter may read the tables of another context (`schema.ts`, `rows.ts`), never write in them.
- A context is imported through its `index.ts`. A slice never imports another slice.

## Ports and errors

- A port is a type written with business words, in the domain. The database, pckt.sh, Expo and GitHub are never named there.
- A business refusal is a `BusinessError`. An adapter turns a violated constraint into one, and `http/errors.ts` alone gives it a status.
- The constraints of the database stay: they decide when two requests arrive at once.

## Kept simple

- No use case without a rule: the route then calls the port.
- No port copies Better Auth ([ADR 0013](../docs/adr/0013-better-auth-stays-behind-one-adapter-on-each-side.md)). It answers under `/api/auth` by itself, and the rest of the server only asks it which account sends a request.
- No event bus, no dependency container, no entity class.

## Tests

- Rule: without a database, seen failing first.
- Use case with rules: with in-memory adapters. The in-memory adapter and the Drizzle one pass the same suite.
- API: the real server on a real database. These tests say that the behaviour did not change: a refactor never edits what they expect.
