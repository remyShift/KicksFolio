# A brand that the catalogue does not know stays on its garment

Nine brands were enough for sneakers. For clothes, the `brands` table now holds more than nine hundred, chosen by hand, and the same table serves both: Nike is one brand, on a pair and on a hoodie. Its owner types the brand of a garment, and the server finds it whatever the capitals, the accents and the punctuation (`brands.ts`). No list has every brand, so a name that it misses is not refused: it is kept on that garment alone, as typed, and marked as not verified. It is never suggested to anyone. "No brand" is an answer of its own, so that it does not look like a question left empty.

## Considered Options

- **Only the brands of the list:** rejected. Someone who owns a garment of a small brand could not say it.
- **Adding what people type to the list:** rejected. Everyone would be offered the mistakes and the jokes of everyone else.
- **Importing the brands of Wikidata:** not now. Of 31 common brands tried, 10 were missing, and companies that are not brands came with the others.
- **Searching in SQL:** not needed. The list is short enough to be read whole, and the rule is then tested without a database.

## Consequences

- A brand to verify is read in the database, then added by a migration: there is no screen for it.
- A sneaker described through the API can name any brand of the list. The app still offers its nine.
