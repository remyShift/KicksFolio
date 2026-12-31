# The backend runs on free plans that stop instead of billing

KicksFolio earns nothing, and its owner refuses any plan that could send a surprise bill. The server is Express 5 in TypeScript, with Drizzle on standard Postgres. The database is at Neon and the server at Vercel, with the pictures in Vercel Blob, both on free plans without a card. At the quota, the service stops. Express was chosen because the owner knows it. Nothing ties the rules to a host (ADR 0006): the server also runs with `pnpm start`, and the pictures can go in a folder.

## Considered Options

- **Next.js for the API:** rejected. It is a full stack framework, and there is no page to render.
- **Cloudflare Workers with D1:** rejected. It meant moving from Postgres to SQLite, and the 10 ms of compute of the free plan may not be enough to check a password.
- **Cloudflare R2 for the pictures:** rejected. It bills past its free quota, and no cap was found.
- **A server at a fixed price:** not now. It costs about 5 € a month and has to be administered. It is where the backend goes if the app earns money, which the free plan of Vercel does not allow, or outgrows the quotas.

## Consequences

- Past its quota, Neon suspends the database until the next month, and Vercel Blob blocks the pictures for 30 days. The app makes photos smaller before sending them, and `/v1/health` does not touch the database.
- Calls to limited routes are counted in the database, not in memory, which several instances of the server would not share.
- Vercel compiles file by file and does not resolve `@/`, so `pnpm run build` bundles the server into one `index.js`.
- Each push on `master` migrates the database, then deploys. For a moment the previous version runs on the new tables, so a column is removed or renamed in two deployments.
- Backups are ours to make.
