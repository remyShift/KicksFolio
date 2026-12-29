# Server data lives in one query cache, kept on the phone

A collection existed in four copies synchronised by hand: the database, two states of the app and the phone's storage. A reload that failed emptied both the screen and the stored copy. The server is now the only source, and TanStack Query the only cache. Its content is stored on the phone, so the collection opens without a network. Each kind of data has one query, in the `shared/` folder of its context from the second slice that reads it, so that a change shows everywhere at once. The unit, the currency and the language are not server data: they stay in Zustand stores.

## Considered Options

- **A Zustand store for each context:** rejected. No new dependency, but loading, refreshing, failing and storing would be ours to write and to test for each kind of data.

## Consequences

- Signing out empties the cache, so the next account on the phone sees nothing of the previous one.
- A new version of the app starts from an empty stored copy, because it may read other shapes. An update over the air (`eas update`) keeps the copy, so a change of shape needs a new version.
- Failed reads and writes are logged in one place, the query client in `src/composition/AppProviders.tsx`. The forms of the account and the bug report are the exceptions: they do not go through it, and log nothing.
