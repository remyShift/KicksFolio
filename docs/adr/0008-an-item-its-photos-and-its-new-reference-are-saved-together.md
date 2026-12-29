# An item, its photos and its new reference are saved together

Adding a sneaker that the catalogue does not know creates a reference, an item and the links to its photos. The three are saved in one transaction: `saveItem` asks for `together`, a port that keeps everything or nothing, and `composition/routes.ts` gives it a Drizzle transaction. An item and a reference are two aggregates, and the usual rule is to change one aggregate at a time. This is a deliberate exception.

## Considered Options

- **Creating the reference first, then the item:** rejected. An item refused afterwards, for an unknown photo for example, would leave its reference in the catalogue that everyone shares.

## Consequences

- Inside the transaction, two people who add the same new model at once end up with the same reference.
- The files of the photos that an item lost are removed after the transaction, because a file cannot come back if the rest is undone. If that fails, the file stays in the storage and the error is logged.
- Followers are told after the transaction too: the item is saved even if the notification fails.
