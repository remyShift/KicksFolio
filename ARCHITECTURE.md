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
| `collection`    | `Item`, what I own, and `Wish`, a reference I want                  |
| `catalog`       | `Reference`, a sneaker model shared by everyone                     |
| `sharing`       | `SharedCollection`, a read-only link, never with the price paid     |
| `social`        | `Follow`, the feed and other collectors' profiles                   |
| `notifications` | The list, the unread ones, the device registration                  |
| `account`       | Identity and session. Other contexts receive an `accountId`         |

## Import rules

`npm run lint` checks them (`lint/module-boundaries.js`).

- `domain/` and `kernel/` import no package. A domain imports only itself, the kernel and the domain of `catalog`.
- `domain/` and `infra/` import the domain of `catalog`, not its `index.ts`: the server reads them too, without React.
- A slice never imports another slice. Duplicate until the third occurrence, then move it to `shared/`. Data read from the backend is the exception: one query per kind of data, in `shared/` from the second slice, so that a change shows everywhere. So is the form of an item, which `add-item` and `edit-item` fill the same way.
- A context is imported through its `index.ts`. Only `collection`, `sharing` and `social` import `catalog`.
- Only `infra/` talks to the backend, and only `composition/` imports `infra/`. Tests can use the in-memory adapters.
- Only `modules/account/infra/auth-client.ts` knows the addresses, the cookie and the errors of Better Auth.
- Only `app/` imports `composition/`.
- A slice holds 15 files at most. Beyond that, split it by intention.

## Colors

- A color is named by its role in `src/ui/theme/tokens.ts`, in light and in dark, and used as a class: `bg-surface`, `text-ink-muted`. `npm run lint` refuses a value written elsewhere (`lint/raw-colors.js`).
- The app follows the theme of the phone. A class changes by itself; `useColors()` gives the same colors to what takes no class, and `AppTheme` to the navigators and the status bar.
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
