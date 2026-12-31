# Architecture

One folder per business context, and one per user intent inside it.

## Structure

```
src/
├── app/                     Expo Router routes, no logic
├── modules/<context>/
│   ├── domain/              Types and rules, plain functions
│   ├── features/<slice>/    One user intent: screen, hook, use case, tests
│   ├── infra/               Adapters: backend and in-memory
│   ├── shared/              Cached data of the context, and what at least three slices use
│   └── index.ts             The only door into the context
├── composition/             Chooses the adapters, gives them to the contexts, and joins two contexts on a screen
├── kernel/                  ShoeSize, nothing else
├── ui/                      Components that know no context
├── platform/                Device, local storage, and how the user wants things shown
└── support/                 Settings, changelog, bug report
```

A folder is created with the first file that needs it.

## Contexts

| Context         | Holds                                                               |
| --------------- | ------------------------------------------------------------------- |
| `collection`    | `Item`, a sneaker I own, `Garment`, and `Wish`, a reference I want  |
| `catalog`       | `Reference`, a sneaker model shared by everyone                     |
| `sharing`       | `SharedCollection`, a read-only link, never with the price paid     |
| `social`        | `Follow`, the feed and other collectors' profiles                   |
| `notifications` | The list, the unread ones, the device registration                  |
| `account`       | Identity and session. Other contexts receive an `accountId`         |

## Import rules

`pnpm run lint` checks them (`lint/module-boundaries.js`, run by Biome).

- `domain/` and `kernel/` import no package. A domain imports only itself, the kernel and the domain of `catalog`.
- `domain/` and `infra/` import the domain of `catalog`, not its `index.ts`: the server reads them too, without React.
- A slice never imports another slice. Duplicate until the third occurrence, then move it to `shared/`. Data read from the backend is the exception: one query per kind of data, in `shared/` from the second slice, so that a change shows everywhere. So is the form of an item, which `add-item` and `edit-item` fill the same way.
- A context is imported through its `index.ts`. Only `collection`, `sharing` and `social` import `catalog`.
- Only `infra/` talks to the backend, and only `composition/` imports `infra/`. Tests can use the in-memory adapters.
- Only `modules/account/infra/auth-client.ts` knows the addresses, the cookie and the errors of Better Auth.
- Only `app/` imports `composition/`.
- A slice holds 15 files at most, which `lint/slice-size.test.js` checks. Beyond that, split it by intention.

## Craft rules

`pnpm run lint` also refuses the anti-patterns below, in the app and in `server/`. The rules of Biome are in `biome.json`, ours in `lint/rules/`, and `lint/craft.test.js` shows what each one refuses and accepts.

- **Long function:** 15 statements, a cognitive complexity of 15 and two levels of nested blocks at most. A file has 300 lines at most.
- **Long parameter list:** three at most, then an object with named fields.
- **Flag argument:** no boolean beside other arguments, in a call or in a signature.
- **Magic number:** a number in a comparison or a calculation has a name. 0, 1, 2, 10, 100 and the parts of a duration do not need one.
- **Dead or duplicate code:** nothing unused, nothing commented out, no two functions with the same body, no two branches that do the same.
- **Silenced types:** no `@ts-nocheck`, and an `@ts-expect-error` says why.
- **Conditional chain:** beyond two `if` on the same value, an object with one entry per case (Strategy) or an exhaustive `switch`. A condition with more than two operators gets a name. No nested ternary.
- **Message chain:** no `a.getB().getC()`. No reading of what a name calls private (`_name`).
- **Classes:** no data class, no refused bequest, no singleton, no class that only delegates.
- **Mutation:** a parameter is never reassigned, changed, sorted or filled.
- **Names:** no `data`, `info`, `Manager` or `utils`, nor a single letter, except coordinates and the two sides of a comparison.
- **Order:** a function comes after the ones that call it, so that a file reads from the top down. An exported one can come first.

A test is free of the limits on length, parameters, flags and numbers. An exception is a `biome-ignore` with its reason.

## Colors

- A color is named by its role in `src/ui/theme/tokens.ts`, in light and in dark, and used as a class: `bg-surface`, `text-ink-muted`. `pnpm run lint` refuses a value written elsewhere (`lint/raw-colors.js`).
- The theme is chosen in the settings of the app, light at first ([ADR 0022](docs/adr/0022-the-theme-is-chosen-in-the-app-light-at-first.md)). A class changes by itself; `useColors()` gives the same colors to what takes no class, and `AppTheme` to the navigators and the bars of the system.
- Texts and fields always set their color: left out, the phone chooses it.

## Ports

- A port is a type written with business words, in the domain, created by the first slice that needs it.
- No `update(id, partial)`: a use case changes the whole object, then the repository saves it.
- An adapter turns a backend error into a business error. It is logged once, at the top.

## Tests

- Domain: every rule, without mocks.
- Use case and screen: with the in-memory adapters, never a mocked backend client. `renderInApp` gives them all to what joins several contexts.
- Adapter: the in-memory one and the backend one pass the same suite.
- Untested code gets a test of its current behaviour before it moves. That test goes when the slice's own tests replace it.
