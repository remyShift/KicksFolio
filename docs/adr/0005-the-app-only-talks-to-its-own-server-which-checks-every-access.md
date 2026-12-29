# The app only talks to its own server, which checks every access

The app talked to the Supabase database directly, so its whole security rested on row level security rules that lived in a dashboard, outside the repository, without tests. The phone also did what only a server can be trusted with, such as creating the notifications of other people. For its accounts, its collections and its catalogue, the app now calls the API of `server/` and nothing else, and the rules of access are TypeScript in this repository. A route says who may call it (`access: 'public'` or `'account'`) or it does not compile. An `account` route receives the account of the session and never reads one from the request.

## Considered Options

- **Keeping Supabase, with its schema and rules in the repository:** rejected. It was the least work, but the rules would stay in SQL policies and the app would stay tied to one provider.
- **Convex, Firebase or Appwrite:** rejected. The first two are not Postgres, so the data and the queries had to be rewritten for a stronger dependency than before. Appwrite pauses an idle project on its free plan and costs the same as Supabase.

## Consequences

- One test goes through every route of the API without a session, and another lists the public ones: opening a new one means adding it there. Two things are outside these tests: the web pages (`createPages`), all public, and what Better Auth answers under `/api/auth`.
- Data that belongs to another account answers 404, not 403, so as not to reveal that it exists.
- What others see of a profile or an item is named field by field (`toPublicProfile`, `toPublicItem`): a new field stays private until it is added there. The `details` of an item go out whole: nothing private belongs in them.
- A secret stays on the server. The app holds none, since anyone can read what it is built with.
