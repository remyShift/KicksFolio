# KicksFolio API

An Express 5 server that will replace Supabase. The app does not call it yet.

```bash
npm install
npm run dev     # http://localhost:3000/v1/health
docker compose up -d --wait   # the Postgres of the tests
npm test
npm run build && npm start
```

## Adding a route

Add it to `src/routes.ts`. Its `access` is required:

- `public`: anyone can call it. Also list it in the test `opens only these routes to anyone`.
- `account`: refused with a 401 without a session. The handler receives the account, and never reads an account id from the request.

An error meant for the caller is thrown as an `HttpError`, and every error leaves as `{ "error": { "code", "message" } }`. Data that belongs to another account answers 404, not 403, so as not to reveal that it exists.

## Database

The tables are in `src/modules/*/schema.ts`, gathered in `src/database/schema.ts`. After a change, `npm run db:generate` writes the migration to commit, and `npm run db:migrate` applies the migrations to `DATABASE_URL`. A migration already on `master` is never edited.

Each test file that needs a database gets its own from `src/database/test-database.ts`. `TEST_DATABASE_URL` replaces the server of `compose.yaml`.

## Import from Supabase

`npm run db:import` copies the catalogue and the collection of one account, in one transaction, and checks the number of rows. It runs on a migrated database whose catalogue is empty, once the new account exists.

| Variable              | Value                                                |
| --------------------- | ---------------------------------------------------- |
| `SOURCE_DATABASE_URL` | A restored copy of the Supabase database, only read  |
| `DATABASE_URL`        | The new database                                     |
| `SOURCE_EMAIL`        | The email of the account in Supabase                 |
| `TARGET_EMAIL`        | The email of the new account                         |

It does not copy the files: a stored path is `<bucket>/<name>` in the old storage.

## Code shared with the app

`@/` points to the app's `src/`. Import only `modules/*/domain` and `kernel/` from it: the rest pulls in React Native.

## Deployment

Vercel compiles each file without resolving `@/` or adding the extensions Node requires, so the deployment succeeds and the server crashes when it starts. `npm run build` bundles everything into `index.js`, which Vercel picks up as the entry point.

Vercel looks for its entry point in files named `app`, `index` or `server`, at the root and in `src/`. Do not create one in `src/`: it would be deployed instead of the bundle.
