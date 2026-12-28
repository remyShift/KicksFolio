# KicksFolio API

An Express 5 server that will replace Supabase. The app calls it when `EXPO_PUBLIC_SERVER_URL` holds its address.

```bash
npm install
docker compose up -d --wait   # Postgres, for the tests and for local development
npm test

cp .env.example .env          # then fill in BETTER_AUTH_SECRET
export KICKSFOLIO_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54331/postgres
npm run db:migrate
npm run dev                   # http://localhost:3000/v1/health
```

`npm run build && npm start` runs what is deployed.

## Adding a route

Add it to `src/routes.ts`. Its `access` is required:

- `public`: anyone can call it. Also list it in the test `opens only these routes to anyone`.
- `account`: refused with a 401 without a session. The handler receives the account, and never reads an account id from the request.

A public route that reads the database also has a `limit`, counted for each address (each /64 in IPv6). A `totalLimit` counts everyone together.

An error meant for the caller is thrown as an `HttpError`, and every error leaves as `{ "error": { "code", "message" } }`. Data that belongs to another account answers 404, not 403, so as not to reveal that it exists.

## Accounts

[Better Auth](https://better-auth.com/docs) answers under `/api/auth`, with its own error shape: signing up, in and out, changing the password, deleting the account. `/v1/me` gives the account of the session and its profile, which is `null` until a username is chosen. `providerPictureUrl` is the picture that Google gives, which the app may take for the profile.

## Database

The tables are in `src/modules/*/schema.ts`, gathered in `src/database/schema.ts`. After a change, `npm run db:generate` writes the migration to commit, and `npm run db:migrate` applies the migrations to `KICKSFOLIO_DATABASE_URL`. A migration already on `master` is never edited.

Each test file that needs a database gets its own from `src/database/test-database.ts`. `TEST_DATABASE_URL` replaces the server of `compose.yaml`.

The HTTP adapters of the app (`src/modules/*/infra/http-*.ts`) are tested here, against the real server and a real database, with the same suite as the in-memory ones: see `src/modules/collection/*.contract.test.ts`.

## Searching a sneaker

`GET /v1/references/search` looks in the catalogue, then in KicksDB, whose answer joins the catalogue. It is the only way a SKU or an outside picture gets in: the app then names the SKU in the item it adds, and what it says of a picture is ignored. Without `KICKSDB_API_KEY`, only the catalogue is searched. The free plan of KicksDB gives 1,000 calls a month: the server stops at 900 over any 31 days (`kicksdb-limit.ts`), and then only the catalogue answers.

## Pictures

`src/files/files.ts` keeps them in Vercel Blob when `BLOB_STORE_ID` is set, or in `FILES_FOLDER` to work locally. `FILES_URL` is their public address. The database only holds their path.

An owner sends each photo with `POST /v1/photos`, then names its id in the item. One that no item took is removed a day later, at the next photo of its owner. `PUT /v1/me/picture` replaces the picture of the profile. A file is removed after its row: if that fails, it stays in the storage and the error is logged.

## Google and Apple

The app gets a token from Apple by itself, and sends it to `POST /api/auth/sign-in/social`. For Google, the same route gives a page to open in the browser, which comes back to `kicksfolio://` with the session. It needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, whose redirect address at Google is `<BETTER_AUTH_URL>/api/auth/callback/google`.

Someone who signs in this way joins the account that has the same address, but only if this address was confirmed. A new account has no profile until its owner chooses a username.

## Emails

Resend sends the link to reset a password, and the one to confirm an address after signing up. It needs `RESEND_API_KEY` and `EMAIL_FROM`. Without them, a local server prints the emails, and a deployed one only logs that they did not leave. The app chooses where a link leads, with `redirectTo` or `callbackURL`: only `kicksfolio://` is accepted.

## Share links

`POST /v1/share-links` keeps the filters chosen by the owner and gives a token. Whoever has it reads the owner and the items the filters keep with `GET /v1/share-links/:token`, without an account and never with the price paid. The app builds the address of the page around the token: `GET /shared.html?token=…`, outside `/v1`, shows the same thing in a browser, as HTML written by the server (`share-page.ts`). `html` escapes every value put in it.

## Following people

`/v1/collectors` searches the profiles, and gives one with its items. `/v1/follows` holds who I follow. An account reads the profile and the items of any other, never the price paid: `toPublicProfile` and `toPublicItem` name the fields that others see, here and in a share link.

## Notifications

`notifier.ts` alone decides when to notify, after an item is added and after a follow. Someone who adds several items in a row notifies their followers once in 15 minutes. The settings of the recipient count, and the text is in the language of each phone. Expo sends the pushes: when it fails, the error is logged and the request still succeeds.

## Bug reports

`POST /v1/bug-reports` opens an issue in this repository, which everyone can read: nothing in it says who sent it. It needs `GITHUB_ISSUES_TOKEN`, a fine-grained token limited to the issues of the repository.

## Import from Supabase

`npm run db:import` copies the catalogue and the collection of one account, in one transaction, and checks the number of rows. It runs on a migrated database whose catalogue is empty, once the new account exists.

| Variable                  | Value                                               |
| ------------------------- | --------------------------------------------------- |
| `SOURCE_DATABASE_URL`     | A restored copy of the Supabase database, only read |
| `KICKSFOLIO_DATABASE_URL` | The new database                                    |
| `SOURCE_EMAIL`            | The email of the account in Supabase                |
| `TARGET_EMAIL`            | The email of the new account                        |

Then `npm run db:import-files` copies the pictures that the new database names. `SOURCE_FILES` is the folder of the backup, where each is at `<bucket>/<name>`, and `KICKSFOLIO_DATABASE_URL`, `FILES_URL` and `BLOB_STORE_ID` or `FILES_FOLDER` are those of the server. Outside Vercel, Blob also asks for `BLOB_READ_WRITE_TOKEN`, or the `VERCEL_OIDC_TOKEN` that `vercel env pull` gives.

An upload counts in the 2,000 a month of the free plan of Vercel Blob, and going over it blocks the store for 30 days. The catalogue needs about 730. Rehearse with `FILES_FOLDER` and a running server, then send to Blob once.

## Code shared with the app

`@/` points to the app's `src/`. Import only `modules/*/domain` and `kernel/` from it: the rest pulls in React Native.

## Deployment

Each push on `master` deploys the server on Vercel, after applying the new migrations to `KICKSFOLIO_DATABASE_URL`. If one fails, the previous version stays online. For a moment, the previous version runs on the new tables: remove or rename a column in two deployments. Pull requests are not deployed.

The variables are those of `.env.example`, with `BLOB_STORE_ID` instead of `FILES_FOLDER`.

Vercel compiles each file without resolving `@/` or adding the extensions Node requires, so the deployment succeeds and the server crashes when it starts. `npm run build` bundles everything into `index.js`, which Vercel picks up as the entry point.

Vercel looks for its entry point in files named `app`, `index` or `server`, at the root and in `src/`. Do not create one in `src/`: it would be deployed instead of the bundle.
