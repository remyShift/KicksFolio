# Sneakers are searched in the catalogue, then at pckt.sh

A SKU or a barcode is searched in our catalogue first, then at pckt.sh, whose answer joins the catalogue with the barcodes of every size, so that a model already known costs nothing, except to refresh its price when it is more than 30 days old. The source is behind a port, `SneakerSource`: the rules never name it, and another source is another adapter chosen in `main.ts`. Its free plan gives 500 credits a month, so the server stops before they are used up ([ADR 0029](0029-the-searches-of-everyone-share-one-call-a-second.md)), and at 100 searches a day for one account. Past that, only the catalogue answers, and the app offers to add the sneaker by hand.

## Considered Options

- **KicksDB:** replaced. It was the first source, but its index held no barcode, so scanning a box found nothing.
- **The older route of pckt.sh, which keeps the format of KicksDB:** rejected at first, because it is deprecated. Used since [ADR 0029](0029-the-searches-of-everyone-share-one-call-a-second.md), to answer several searches in one call.
- **Reading StockX pages with a robot:** rejected. Its terms forbid it and the site is protected against it.
- **The official API of StockX:** rejected. Its terms forbid commercial use and keeping the data.
- **Turning the search off in the app when no credit is left:** rejected. The models already in the catalogue could no longer be found.

## Consequences

- Only the search adds a SKU or an outside picture to the catalogue. What the app says of them is not believed, since everyone sees the result.
- A reference described by hand has no picture. The source is asked for one when someone first wishes it, by SKU, else by name, and a name only counts when a single result has the same brand, model and gender.
- The owner gets an email, and an issue labelled `search-limit`, as the searches run low and when they are used up.
- The table that counts the calls is still called `kicksdb_calls`. Renaming it takes two deployments, for a name that only the adapter sees.
