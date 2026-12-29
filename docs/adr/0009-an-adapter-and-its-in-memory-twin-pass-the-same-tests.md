# An adapter and its in-memory twin pass the same tests

The tests of the app mocked the Supabase client. Moving one file broke ten suites, and a mock said nothing of what the backend really answered. Tests of use cases and screens now run on in-memory adapters, and one suite for each port (`*.contract.ts`) holds what every adapter of it must do. In the app, the in-memory adapter and the HTTP one pass it, the latter against the real server on a real Postgres. That suite is what allowed the backend to change under the app.

## Considered Options

- **Mocking the client of the backend:** rejected, for the reasons above. A mock only stands at a boundary the test cannot cross: the network, a native module, the router.
- **In-memory adapters for every context of the server:** rejected. Only `collection`, `catalog` and `notifications` have them, because their use cases hold rules. The others are tested through the API, on a real database, and each in-memory adapter is code to maintain.

## Consequences

- The sessions of the app are the exception: only the HTTP adapter is tested, so the in-memory one proves nothing of the real session.
- The tests of the server need a Postgres: `docker compose up` locally, a service in CI.
- The contracts of the HTTP adapters run in `server/`, with Vitest, while the rest of the app runs with Jest.
- A rule taken out of the SQL gets a test without a database. The tests of the API keep what they expect: they say that a refactor changed nothing.
