# One folder per business context, and one per user intent inside it

The app was layered by technical role. `domain/` held classes that called a proxy and logged its error, while the real rules sat in the Supabase proxies, the form schemas and the hooks. One file, `authContext.tsx`, held the session, the collection, the wishlist, the follows and the notifications, and 40 files depended on it. Code now goes in `src/modules/<context>/`, one of six business contexts (`collection`, `catalog`, `sharing`, `social`, `notifications`, `account`), then in `features/<slice>/`, one user intent with its screen, hook, use case and tests side by side. `domain/` holds the rules and the ports, `infra/` the adapters, and `composition/` alone chooses which adapter each context gets. `lint/module-boundaries.js` refuses an import that crosses these lines, so the structure does not rest on review. `ARCHITECTURE.md` lists the rules.

The effort goes where there are rules: the item, the shoe size, the reference and the filters. The rest is reading and writing, and stays simple.

## Considered Options

- **Entity classes:** rejected. React compares state by reference and the local cache goes through JSON, which drops methods. The rules are plain functions next to immutable types.
- **An event bus:** rejected. Notifications would be its only consumer.
- **A dependency container:** rejected. A `composition/` folder and parameters are enough.
- **Event sourcing, or separate read and write models:** rejected. Nothing needs the history, and the app mostly reads and writes the same shapes.
- **A context for the wishlist:** rejected. Three actions do not justify one, so `Wish` lives in `collection` with a type of its own.
- **A port in front of Expo Router, i18n or haptics:** rejected. Nobody plans to replace them.

## Consequences

- `social` and `sharing` each have their own type for an item seen by someone else. Two contexts that share a type are harder to change than two that look alike.
- Code is duplicated between slices until its third use, then moves to `shared/`.
- `kernel/` holds the shoe size alone: two copies of its conversion table would drift apart.
