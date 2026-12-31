# KicksFolio API

The Express 5 server of the app, which finds its address in `EXPO_PUBLIC_SERVER_URL`.

```bash
pnpm install
docker compose up -d --wait   # Postgres, for the tests and for local development
pnpm test

cp .env.example .env          # then fill in BETTER_AUTH_SECRET
export KICKSFOLIO_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54331/postgres
pnpm run db:migrate
pnpm run dev                  # http://localhost:3000/v1/health
```

`pnpm run build && pnpm start` runs what is deployed.

## Adding a route

Write it in the slice of its use case, as [ARCHITECTURE.md](ARCHITECTURE.md) says, and list it in `src/composition/routes.ts`. Its `access` is required:

- `public`: anyone can call it. Also list it in the test `opens only these routes to anyone`.
- `account`: refused with a 401 without a session. The handler receives the account, and never reads an account id from the request.

A public route that reads the database also has a `limit`, counted for each address (each /64 in IPv6). A `totalLimit` counts everyone together.

A refusal of the business is thrown as a `BusinessError`, which `src/http/errors.ts` turns into a status. A malformed request is an `HttpError`. Both send their message to the caller, and every error leaves as `{ "error": { "code", "message" } }`. Data that belongs to another account answers 404, not 403, so as not to reveal that it exists.

## Accounts

[Better Auth](https://better-auth.com/docs) answers under `/api/auth`, with its own error shape: signing up, in and out, changing the password, deleting the account. `/v1/me` gives the account of the session and its profile, which is `null` until a username is chosen. `providerPictureUrl` is the picture that Google gives, which the app may take for the profile.

## Database

The tables are in `src/modules/*/infra/schema.ts`, except those of Better Auth (`src/modules/account/infra/better-auth/schema.ts`) and the call counters (`src/database/call-counts.ts`). `src/database/schema.ts` gathers them all. After a change, `pnpm run db:generate` writes the migration to commit, and `pnpm run db:migrate` applies the migrations to `KICKSFOLIO_DATABASE_URL`. A migration already on `master` is never edited.

Each test file that needs a database gets its own from `src/database/test-database.ts`. `TEST_DATABASE_URL` replaces the server of `compose.yaml`.

The HTTP adapters of the app (`src/modules/*/infra/http-*.ts`) are tested here, against the real server and a real database, with the same suite as the in-memory ones: see `src/modules/collection/*.contract.test.ts`.

## Searching a sneaker

`GET /v1/references/search` looks in the catalogue, then in [pckt.sh](https://pckt.sh/docs), whose answer joins the catalogue. A SKU or an outside picture gets in this way, or the one below: the app then names the SKU in the item it adds, and what it says of a picture is ignored. Without `PCKT_API_KEY`, only the catalogue is searched. The free plan of pckt.sh gives 500 credits a month, and a call costs 0.6 at most: the server stops at 800 calls over any 31 days (`search-quota.ts`), and then only the catalogue answers. The owner hears at 50, 75, 80, 90 and 95% of these calls, once in 31 days for each, then once a day while they are used up, or while pckt.sh itself has no more credits: by an issue labelled `search-limit`, with `GITHUB_ISSUES_TOKEN`, and by an email to contact@kicksfolio.com, with the keys of [Emails](#emails). The logs say it too, with `[search-limit]`. The plan also gives one call a second, for everyone at once: the searches wait in the table `waiting_searches`, and one call asks for up to 50 of them (`grouped-source.ts`, [ADR 0029](../docs/adr/0029-the-searches-of-everyone-share-one-call-a-second.md)). A price older than 30 days is given at once, and refreshed in the places left free. Another source is another adapter: a `SneakerCalls` beside `infra/pckt.ts`, chosen in `main.ts`.

A reference described by hand has no picture. When someone wishes one, `completeReference` asks the source for it by its SKU, or else by its name, once for each reference. A name only counts when a single result has the same brand, model and gender: everyone sees the picture.

With `SNEAKER_SOURCE=recorded`, the search asks nobody: it finds the invented sneakers of `infra/recorded-sneakers.ts`, by their SKU (`TEST-001`), a barcode or their name, and spends nothing.

## Clothes

`/v1/clothes` lists, adds and changes the clothes of the account, and `DELETE /v1/items/:itemId` removes one, like a sneaker. A photo, a type and a colour are enough. In the app, nobody else sees them, not even their number ([ADR 0024](../docs/adr/0024-a-garment-is-an-item-without-a-reference-that-only-its-owner-sees.md)).

`GET /v1/brands?search=` gives the brands to choose from. A garment can also have none, or one that the list misses, which stays to verify ([ADR 0025](../docs/adr/0025-a-brand-that-the-catalogue-does-not-know-stays-on-its-garment.md)). To see them:

```sql
select unverified_brand, count(*) from clothing_item_details
where unverified_brand is not null group by 1 order by 2 desc;
```

A brand is added by a migration, which also gives its id to the garments that name it and empties their `unverified_brand`.

## Pictures

`src/files/files.ts` keeps them in Vercel Blob when `BLOB_STORE_ID` is set, or in `FILES_FOLDER` to work locally. `FILES_URL` is their public address. The database only holds their path.

An owner sends each photo with `POST /v1/photos`, then names its id in the item. One that no item took is removed a day later (`DAYS_TO_USE_A_PHOTO`), at the next photo of its owner. `PUT /v1/me/picture` replaces the picture of the profile. A file is removed after its row: if that fails, it stays in the storage and the error is logged. The files of an account are removed before it (`composition/remove-files-of.ts`): if that fails, the account stays.

## Google and Apple

The app gets a token from Apple by itself, and sends it to `POST /api/auth/sign-in/social`. For Google, the same route gives a page to open in the browser, which comes back to `kicksfolio://` with the session. It needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, whose redirect address at Google is `<BETTER_AUTH_URL>/api/auth/callback/google`.

Someone who signs in this way joins the account that has the same address, but only if this address was confirmed. A new account has no profile until its owner chooses a username.

## Emails

Resend sends the link to reset a password, and the one to confirm an address after signing up. It needs `RESEND_API_KEY` and `EMAIL_FROM`. Without them, a local server prints the emails, and a deployed one only logs that they did not leave. The app chooses where a link leads, with `redirectTo` or `callbackURL`: only `kicksfolio://` is accepted.

## Share links

`POST /v1/share-links` keeps the filters and the lifetime chosen by the owner (`day`, `week`, `month` or `permanent`, a week by default) and gives a token. `kinds` says what the link shows, `sneakers`, `clothes` or both, and it is the sneakers alone when it is left out ([ADR 0026](../docs/adr/0026-a-link-shows-clothes-only-when-its-owner-chooses-them.md)). An expired link answers like an unknown one. Whoever has it reads the owner and what the filters keep with `GET /v1/share-links/:token`, without an account and without the price paid nor the note. The app builds the address of the page around the token: `GET /shared.html?token=…`, outside `/v1`, shows the same thing in a browser, as HTML written by the server (`features/open-link/page.ts`). `html` escapes every value put in it.

## Following people

`/v1/collectors` searches the profiles, and gives one with its items. `/v1/follows` holds who I follow. An account reads the profile and the items of any other, never the price paid: `toPublicProfile` and `toPublicItem` name the fields that others see, here and in a share link, and `toPublicGarment` those of a garment in a link.

## Notifications

The `notify` slice alone decides when to notify, after an item is added and after a follow. Someone who adds several items in a row notifies their followers once in 15 minutes (`QUIET_MINUTES`). The settings of the recipient count, and the text is in the language of each phone. Expo sends the pushes: when it fails, the error is logged and the request still succeeds.

## Bug reports

`POST /v1/bug-reports` opens an issue in this repository, which everyone can read: nothing in it says who sent it. It needs `GITHUB_ISSUES_TOKEN`, a fine-grained token limited to the issues of the repository.

## Code shared with the app

`@/` points to the app's `src/`. Import only `modules/*/domain` and `kernel/` from it: the rest pulls in React Native.

## Deployment

Each push on `master` deploys the server on Vercel, after applying the new migrations to `KICKSFOLIO_DATABASE_URL`. If one fails, the previous version stays online. For a moment, the previous version runs on the new tables: remove or rename a column in two deployments. Of the other branches, only `env-test` is deployed, [to the server of test](#the-server-of-test).

The variables are those of `.env.example`, with `BLOB_STORE_ID` instead of `FILES_FOLDER`.

Vercel compiles each file without resolving `@/` or adding the extensions Node requires, so the deployment succeeds and the server crashes when it starts. `pnpm run build` bundles everything into `index.js`, which Vercel picks up as the entry point.

Vercel looks for its entry point in files named `app`, `index` or `server`, at the root and in `src/`. Do not create one in `src/`: it would be deployed instead of the bundle.

### The server of test

The Preview environment of the same Vercel project is the server of test, with its own database at Neon and its own pictures ([ADR 0027](../docs/adr/0027-a-server-of-test-searches-recorded-sneakers.md)). It deploys the branch `env-test` alone, always at the same address: `https://kicksfolio-api-git-env-test-remyshifts-projects.vercel.app`. To try a branch before it is merged, put it there:

```bash
git push --force origin HEAD:env-test
```

Its variables are those of Preview, kept for this branch: `SNEAKER_SOURCE=recorded`, and never `PCKT_API_KEY`. Its catalogue is a copy of the real one, which does not follow it by itself. The migrations of the branch stay in the database of test. [The README of the app](../README.md#against-the-server-of-test) says how to install the app against it.

Once Vercel says that it is deployed, `pnpm run check:online` does there what a new collector does: it creates an account, finds a SKU and a barcode, sends a photo, adds a pair, then deletes the account. It names the step that fails. It sees what the tests on a computer cannot, such as a missing variable or a store that refuses the photos. A migration that fails stops the deployment, and the previous version stays online: the check would then pass on that one.
