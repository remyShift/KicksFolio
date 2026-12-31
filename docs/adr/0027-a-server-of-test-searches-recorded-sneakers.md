# A server of test searches recorded sneakers

The app installed on a phone to try a change spoke to the only server online: it wrote in the real database and spent the credits of pckt.sh, which everyone shares (ADR 0010). A server of test now runs beside it, with its own database, accounts and pictures: the Preview environment of the same Vercel project, which deploys the branch `env-test`. With `SNEAKER_SOURCE=recorded`, it searches a few invented sneakers of the repository instead of pckt.sh, through the same port, `SneakerSource`. It refuses to start with the key of pckt.sh as well: a key left there by mistake would spend the real credits without a word.

## Considered Options

- **A second free account at pckt.sh:** rejected. Its terms forbid getting around its limits, and losing the account would stop the real scan too.
- **A second key of the same account:** rejected. The credits belong to the account, so the two servers would still share them.
- **No key at all:** rejected. Only the catalogue answers then, and what follows a new sneaker cannot be tried.
- **A server on the computer of the owner:** kept for the end-to-end tests. A phone away from it could not reach it.
- **A branch of the real database:** rejected. It would copy the accounts, and share the compute time of the free plan.
- **A second Vercel project:** rejected. It would deploy `master` at the same time as the real server, so a change could not be tried before, and the variables would be in two places.
- **An environment named test:** not on the free plan. Preview is the only one that it puts online beside Production.

## Consequences

- Scanning a real box finds nothing on the server of test, unless its sneaker was added there. That is tried on the real one.
- The recorded sneakers are invented, one for each case that a screen must show, with barcodes that no box has: the repository is public, and the pictures of a shop are not ours.
- Google, the emails and the issues are off there, until someone needs them.
- The branch is `env-test`, not `test`: Git cannot keep a branch `test` beside branches such as `test/share-links`.
- One branch is tried at a time, and its migrations stay in the database of test. When they get in the way, that database is emptied.
- Vercel asks for an account to open a preview: the address of this branch is an exception, for the app to reach it.
