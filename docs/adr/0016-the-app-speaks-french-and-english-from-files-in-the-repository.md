# The app speaks French and English, from files in the repository

Every string the app shows is in `src/locales/fr/` and `src/locales/en/`, one file for each subject, read by i18next. The two languages ship inside the app: no service holds the texts, and changing one means publishing a version, or an update over the air. The app starts in the language of the phone when it is one of the two, in English otherwise, and the settings change it. The server writes what it sends on its own (emails, notifications, the page of a share link) in the language of who reads it.

## Consequences

- A key added to one language is added to the other. A test compares the two (`src/locales/i18n.test.ts`).
- The plural forms of i18next are not used. They need `Intl.PluralRules`, which Hermes probably does not have.
- The names of models and their descriptions come from the source of sneakers, and are shown as they are.
