# The server keeps its rules apart from its technique

The server was sorted by context, but SQL, business rules and HTTP errors were mixed inside each one, and the name of the source of sneakers was in nine files. The owner wants to change the technique (database, source, host) without the behaviour moving. The server now follows the structure of the app (ADR 0001): `domain/` holds the rules and the ports, a use case in `features/<slice>/` receives ports, `infra/` holds Drizzle and the calls to other services, and `composition/` joins them. `lint/server-boundaries.js` checks it: a rule cannot import Drizzle, Express or an adapter. `server/ARCHITECTURE.md` lists the rules.

A business refusal is a `BusinessError`, and `http/errors.ts` alone gives it a status.

## Considered Options

- **A use case for every route:** rejected. Reading one's settings has no rule, so the route calls the port.
- **Forbidding an adapter to read the tables of another context:** rejected. A list that joins two contexts stays one SQL query behind a port. The adapter may read these tables, never write in them.
- **Moving the constraints of the database into the rules:** rejected. When two requests arrive at once, only the database can decide. The adapter turns a violated constraint into a `BusinessError`.
- **Classes:** not now. The reasons of ADR 0001, React and the local cache, do not hold on a server. But a rule is written once for the app and the server, so it works on plain objects, and nothing here holds a state that a class would protect. The owner chose to keep functions, and to move the server to classes when outfits arrive.
- **An event bus, a dependency container:** rejected, for the reasons of ADR 0001.

## Consequences

- Another host for Postgres is an address and a transfer of data. Another database means rewriting the tables, the migrations, the Drizzle adapters and the locks.
- The ports assume a database that can save everything or nothing (ADR 0008). One without transactions would change use cases too.
- The server imports `domain/` and `kernel/` from the app, so that a rule is written once. These folders therefore import no package.
