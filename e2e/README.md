# End-to-end tests

They run the real app on an iOS simulator, against the real server and a real database, all on this Mac, with invented data. They are run by hand before a release, not by CI.

## Install once

- Xcode with an iOS simulator, Android Studio (its Java is used), and `pnpm install` at the root and in `server/`.
- [Maestro](https://docs.maestro.dev) 2.14 or later in `~/.maestro`.
- A local Postgres. Its address is in [`settings.json`](settings.json), with the port of the server: change them there.

## Run

```bash
pnpm exec expo prebuild --platform ios   # only without an ios/ folder
pnpm run e2e:build                       # again after each change of the app
pnpm run e2e                             # every flow, on an iPhone Air
pnpm run e2e add-pair                    # one flow, by its file name
pnpm run e2e --device "iPhone SE (3rd generation)"
```

Run them on both: the iPhone SE has the smallest screen. `pnpm run e2e` creates its own simulator, `KicksFolio e2e - <model>`, because the flows erase the app and the keychain. It drops and creates again the database `kicksfolio_e2e`, starts the server, then stops what it started. It refuses to run when the server or the database is not on this Mac, and when the app was built for another server.

When a flow fails, Maestro prints a folder with the screenshot and the content of the screen.

## Flows

| File                 | Checks                                                                              |
| -------------------- | ----------------------------------------------------------------------------------- |
| `sign-up`            | A new account ends on its home                                                      |
| `sign-in`            | A wrong password is refused, the right one shows the pair of the account            |
| `add-pair`           | A pair found by its SKU is saved, and still there after a relaunch                  |
| `rename-typo`        | A corrected typo keeps the SKU and the value                                        |
| `rename-other-model` | Another model warns first: cancelled it changes nothing, confirmed it drops the SKU |
| `share-collection`   | The link opens the collection without an account, and hides the price paid           |

Each flow makes its own account, so they run in any order. `flows/steps/` holds what they share.
