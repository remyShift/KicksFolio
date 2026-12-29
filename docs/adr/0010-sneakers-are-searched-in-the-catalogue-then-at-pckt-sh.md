# Sneakers are searched in the catalogue, then at pckt.sh

A SKU or a barcode is searched in our catalogue first, then at pckt.sh, whose answer joins the catalogue with the barcodes of every size, so that a model already known costs nothing, except to refresh its price when it is more than 30 days old. The source is behind a port, `SneakerSource`: the rules never name it, and another source is another adapter chosen in `main.ts`. Its free plan gives 500 credits a month and a search costs 0.8, so the server stops at 600 searches over any 31 days, and at 100 a day for one account. Past that, only the catalogue answers, and the app offers to add the sneaker by hand.

## Considered Options

- **KicksDB:** replaced. It was the first source, but its index held no barcode, so scanning a box found nothing.
- **The older route of pckt.sh, which keeps the format of KicksDB:** rejected. One call instead of two, for 0.6 credit, but it is deprecated.
- **Reading StockX pages with a robot:** rejected. Its terms forbid it and the site is protected against it.
- **The official API of StockX:** rejected. Its terms forbid commercial use and keeping the data.
- **Turning the search off in the app when no credit is left:** rejected. The models already in the catalogue could no longer be found.

## Consequences

- Only the search adds a SKU or an outside picture to the catalogue. What the app says of them is not believed, since everyone sees the result.
- A reference described by hand has no picture. The source is asked for one when someone first wishes it, by SKU, else by name, and a name only counts when a single result has the same brand, model and gender.
- An issue labelled `search-limit` opens when the searches run low, at 480, and when they are used up.
- The plan allows one call a second for everyone, and a search makes two: it takes a little over a second.
- The table that counts the searches is still called `kicksdb_calls`. Renaming it takes two deployments, for a name that only the adapter sees.
