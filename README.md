# KicksFolio

A mobile app, for iOS and Android, to keep a sneaker collection.

- Add a pair by hand, by SKU or by scanning the barcode of its box, with photos, size, condition, price paid and estimated value.
- Browse, sort and filter the collection as cards or as a list.
- Keep a wishlist.
- Share the collection as a read-only link, filtered or not.
- Follow other collectors and see what they add.
- Read it in French or in English, with EU or US sizes.

## Stack

Expo and React Native, Expo Router, NativeWind, TanStack Query, React Hook Form with Zod, Jest. The backend is the Express API of [`server/`](server/README.md).

## Run it

It needs Node 22 or later, pnpm (`npm install -g pnpm`), and Xcode or Android Studio. Expo Go is not enough: the app has native modules.

```bash
pnpm install
pnpm run ios   # or pnpm run android
```

With a `.env` file at the root:

| Variable                        | For                                      |
| ------------------------------- | ---------------------------------------- |
| `EXPO_PUBLIC_SERVER_URL` | The server, required, without a slash at the end: `https://api.kicksfolio.com` |
| `EXPO_PUBLIC_PROJECT_ID`        | Push notifications: the EAS project      |

Everything named `EXPO_PUBLIC_` ends up in the app, where anyone can read it.

Once the app is installed on a simulator, `pnpm start` is enough to work on it.

### On an iPhone, without a paid Apple account

```bash
pnpm run ios:free-account
```

It installs a separate app, `app.kicksfolio.test`, that runs without the Mac. The iPhone is plugged in, with its developer mode on. Xcode holds the Apple account (Settings > Accounts) and an Apple Development certificate (Manage Certificates).

- It gets no push, its Apple button fails, and a share link opens the web page: Apple only signs these for a paid account.
- It stops after 7 days. Running the command again keeps its data.
- It generates `ios/` again. `pnpm exec expo prebuild --clean --platform ios` brings back the one of the app.

### Against the server of test

```bash
EXPO_PUBLIC_SERVER_URL=https://kicksfolio-api-git-env-test-remyshifts-projects.vercel.app pnpm run ios:free-account
```

The variable of the command wins over the one of `.env`. This server has its own accounts, and no real one. It finds the sneakers of its catalogue, a copy of the real one, and those of [`recorded-sneakers.ts`](server/src/modules/catalog/infra/recorded-sneakers.ts). The app replaces the one installed with the same command: sign up again, and run it without the variable to come back.

## Work on it

[ARCHITECTURE.md](ARCHITECTURE.md) says where code goes: one folder per business context, one per user intent inside it. [docs/adr/](docs/adr/) says why, one decision per file. [CLAUDE.md](CLAUDE.md) holds the rules of the repository, for people too.

| Command                  | Does                                               |
| ------------------------ | -------------------------------------------------- |
| `pnpm test`              | Runs the tests, `pnpm test <path>` some of them    |
| `pnpm run typecheck`     | Checks the types                                   |
| `pnpm run lint`          | Checks the code, the imports and the craft rules   |
| `pnpm run knip`          | Finds unused files and dependencies                |
| `pnpm run format`        | Formats the code                                   |
| `pnpm run build:ios:dev` | Builds with EAS, see `package.json` for the others |

CI runs the first four and the format check on every pull request.

[e2e/README.md](e2e/README.md) says how to run the main journeys on a simulator before a release.

## Help

Open an [issue](https://github.com/remyShift/KicksFolio/issues), or write to contact@kicksfolio.com.

## License

Copyright remyShift. The code can be read, and run for a noncommercial purpose, but not copied, changed or distributed: [PolyForm Strict 1.0.0](LICENSE.md). The name and the logo of KicksFolio are not licensed. The fonts and the libraries keep the license of their authors.
