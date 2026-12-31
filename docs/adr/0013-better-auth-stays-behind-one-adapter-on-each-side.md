# Better Auth stays behind one adapter on each side

Better Auth keeps the accounts, the passwords and the sessions, and answers the app directly under `/api/auth`. It had spread past its adapters: our own call limits were counted in its table, any file of the server could import it, and the app read its cookie and its errors in the client that every context uses. Changing the provider would have touched all of these.

It now has one place on each side. On the server, `server/src/modules/account/infra/better-auth/` holds its configuration and its tables, and gives the rest two functions: one answers under `/api/auth`, the other says which account sends a request. `pnpm run lint` refuses an import of Better Auth, or of its tables, anywhere else. Our limits have their own table, `call_counts`. In the app, `src/modules/account/infra/auth-client.ts` alone knows its addresses, its cookie and its errors. It offers signing up, in and out in our own words, and `src/platform/server.ts` only carries a cookie.

## Considered Options

- **Our own routes in front of Better Auth, such as `POST /v1/session`:** rejected. The app would then never notice another provider, but about eight routes would repeat the API of Better Auth without adding a rule. Its limits against password guessing only work through its own handler, so each of these routes would have to keep that protection. This becomes worth it if the provider changes while published versions of the app must keep working.
- **A sign-up and sign-in port in the domain of the server:** rejected for the same reason. No rule of ours decides anything there. In the app, the `Accounts` port exists because screens are tested against it.
- **Moving `users` with the other tables of Better Auth:** rejected. Every context points to an account by its id, whoever keeps the passwords. The table stays in `infra/schema.ts`, and another provider would fill it.

## Consequences

- Another provider means rewriting the `better-auth/` folder of the server and `auth-client.ts` in the app, then the setup that names it in `main.ts` and `config.ts`. The suites in `server/src/modules/account/*.contract.test.ts` say whether the app still works with it.
- The code is the smaller part of such a change. Passwords and the Google and Apple links would have to be moved, and everyone would sign in again.
- An installed version of the app speaks to Better Auth. It stops signing people in on the day the server changes provider.
- The variables `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` keep their names: renaming them only adds a step on the host.
