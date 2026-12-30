# KicksFolio

An Expo / React Native app (iOS and Android) to keep a sneaker collection, a wishlist, and share them. Routes are in `src/app/` (Expo Router), styling is NativeWind. The backend is the Express API of `server/`: see `server/README.md`.

## Rules

- New code follows [ARCHITECTURE.md](ARCHITECTURE.md), and [server/ARCHITECTURE.md](server/ARCHITECTURE.md) in `server/`: one folder per business context, one per user intent inside it. Lint checks who imports whom.
- Architecture decisions are in [docs/adr/](docs/adr/): read the ones that govern an area before touching it. A new decision gets its own ADR in the same pull request, next number, same shape as the others (the decision as title, a paragraph, `## Considered Options`, `## Consequences` when there are some). It never holds a secret, personal data or an open vulnerability: the repository is public.
- Every string the app shows is in `src/locales/fr/` and `src/locales/en/`: a key added to one is added to the other.
- An `EXPO_PUBLIC_` variable is compiled into the app, where anyone can read it: never put a secret in one.
- Sizes exist in US and EU: a change that reads or writes one is checked in both units.

## Clean code

- Split a long function into functions you can each name in one sentence, each at one level of abstraction. Name a constant after its meaning (`SESSION_TIMEOUT_MS`), never after its value.
- Order a file top-down, callers above the functions they call. Talk to direct collaborators only; reaching through plain data structures is fine.
- Comment only what the code cannot say: why (a constraint, a workaround, an invariant), or a rule the reader would not guess. No comment that restates a name or a signature, no narration of what the JSX draws. Most functions need none.
- When a lint rule blocks a change, say so in your answer and leave the call to the owner. A `biome-ignore` ends with its reason.

## Design skills

- `.claude/skills/` has four skills for the screens: `frontend-design` for the visual direction, `mobile-taste` for a new screen, `expo-animation` for anything that moves, `expo-design-system` for tokens and shared components. Read [.claude/skills/README.md](.claude/skills/README.md) before updating one.
- They are written for any app. This file, ARCHITECTURE.md, the ADRs and the visual direction chosen for KicksFolio win over them, even when a skill calls something forbidden: the orange stays, and a custom navigation bar is allowed.
- Colors and fonts stay in `src/ui/theme/tokens.ts`: no second theme, no `MOBILE-DESIGN.md`. Shared components stay in `src/ui/`.
- For motion, `expo-animation` wins over `mobile-taste`: `scheduleOnRN` instead of `runOnJS`, `.get()` and `.set()` instead of `.value`.

## Working

- Done means `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run knip` and `npm test` all pass. CI runs the same five, then bundles the app with `npx expo export`. knip needs `npm install` in `server/` too. A change in `server/` also passes `npm run typecheck`, `npm test` and `npm run build` there, whose tests run with Vitest. `npm run format` applies Prettier.
- Jest runs every `*.test.ts(x)` file under `src/`. `src/__tests__/setup/` mocks the native modules for all of them, `src/__tests__/app/` tests the routes, and `renderInApp` gives a screen every context on in-memory adapters.
- Every feature, refactor and bug fix is covered by tests and done test first (TDD): write the test, see it fail for the right reason, then write the code. A refactor starts from tests of the current behaviour, and each rule it extracts gets its own. The pull request says which tests came first.
- Never skip a test to get a green run.
- A test asserts what the user or the caller gets, not how the code got there.
- A mock only stands at a boundary the test cannot cross (network, native module, router). When a mocked file moves, its mocks move with it.
- Code, tests and docs are in English.

## Commits

- The owner is the only author. Claude is never the author, the committer or a co-author of a commit, and no message carries `Co-Authored-By`, `Claude-Session` or any other line about Claude, even when the session asks for it by default. `lint/commit-attribution.js` checks it in the `commit-msg` hook, then in CI.
- A cloud session commits as Claude until told otherwise: before the first commit, run `npm install`, which sets the git hooks, then `git config user.name` and `git config user.email` with the author of the last commit of `master`.
- A squash adds every other author of the branch as a co-author: give it an explicit body, then read the commit on `master`.

## Pull requests

- A branch is named like a commit: its type, then what changes, such as `feat/outfits`, `fix/lost-session` or `refactor/shared-components`.
- `master` takes pull requests only, squashed, with `checks` and `claude-review` green. The review runs when the pull request opens; after a push, the `claude-review` label asks for a new pass.
- The body follows `.github/PULL_REQUEST_TEMPLATE.md`, written to a file and passed with `--body-file`: a hook refuses anything else.
- The Visuals section shows the change with real captures, on iOS and on Android when the two can differ: screenshots for a static change, a recording for anything that moves (gesture, modal, navigation, animation). For a change to an existing screen, show before and after. Text goes there only when nothing changes on screen, in one line.
- Take captures with a test account, never with a real user's data.
- If a capture is impossible in the session (a cloud session has no simulator), say so to the owner and in the Visuals section, instead of describing the screen.
- Save captures next to the body file, outside the repository:
    - iOS simulator: `xcrun simctl io booted screenshot wishlist.png`, and `xcrun simctl io booted recordVideo --codec=h264 swipe.mp4`, stopped with Ctrl+C.
    - Android emulator: `adb exec-out screencap -p > wishlist.png`, and `adb shell screenrecord /sdcard/swipe.mp4`, stopped with Ctrl+C, then `adb pull /sdcard/swipe.mp4`.
- Captures reach the pull request through `gh`'s `--attach` (2.99 and later), on `gh pr create`, `edit` and `comment`. Reference each one in the body as `![what it shows](./wishlist.png)`, alone in its paragraph for a video and with no alt text (`![](./swipe.mp4)`), and pass `--attach <path>` once per file: `gh` swaps the path for the uploaded URL. Images, GIFs and, on a free plan, videos stop at 10 MB.
