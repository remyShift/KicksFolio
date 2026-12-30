# A color is named by its role, in one file

Raw colors were written about 300 times in 76 files, with four different oranges: changing the one of the config changed only part of the app. Every color now has a role (`primary`, `surface`, `ink-muted`) and its value in `src/ui/theme/tokens.ts`, in light and in dark. The palette of Tailwind is removed, and `lint/raw-colors.js` refuses a value written elsewhere. The app is shown in one of the two themes (ADR 0022 says which): a class changes by itself, and what takes no class (icons, navigators, status bar) reads the same tokens.

## Considered Options

- **Relying on the removed palette, without a lint rule:** rejected. A class that no longer exists raises no error, the element only loses its color.
- **Moving to NativeWind 5 and Tailwind 4 at the same time:** not now. It was a release candidate. With the values in `tokens.ts`, that move will mostly touch the config.
- **Storybook:** rejected. One more dependency, for an app with one person working on it.

## Consequences

- Texts and fields always set their color: left out, the phone chooses it, which can be unreadable in the other theme.
- The page of a share link, served as HTML, has its own copy of the colors. `app.json` also writes those of the native splash screen and icons by their value, where lint does not look.
- Spacing keeps the scale of Tailwind, and corners are still written in the screens.
