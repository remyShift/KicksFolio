# A share link is read-only, hides the price paid and expires

A collection is shared by a link that anyone can open, without an account, in the app or in a browser. Its token is the only protection, so it is made on the server from 128 random bits. The link shows the items that the filters of its owner keep, never the price paid, in the app and on the page alike: both go through one use case, `openLink`. The owner chooses how long it works, a day, a week, a month or for good, and it is a week unless they choose.

## Considered Options

- **A button to turn a link off:** rejected by the owner, who prefers a lifetime chosen when sharing.
- **Tying sharing to follows:** rejected. A link works for someone who has no account, and `sharing` knows nothing of `social`.

## Consequences

- The app cannot take back a link sent to the wrong person. Its owner writes to contact@kicksfolio.com, as the privacy policy says, and the link is disabled by hand.
- An expired link answers like an unknown one, so nobody learns that it existed. Its row stays until the account is deleted.
- The links made before lifetimes existed stay permanent.
- `SharedItem` has no field for the price paid, and the server builds it from named fields: a private field added to `Item` does not leak into a link. `details` is the exception: it is public as a whole, so a private field does not go there.
