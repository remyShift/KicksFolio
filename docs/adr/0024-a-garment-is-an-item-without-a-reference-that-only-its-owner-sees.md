# A garment is an item without a reference, that only its owner sees

Someone can now keep their clothes next to their sneakers. A garment is a row of `collection_items`, like a sneaker, so that its photos, its price and later an outfit work the same way for both. It has no product: nobody can name the reference of a white T-shirt, so what describes it (type, main colour, name, size, tags) is in `clothing_item_details`. Only a photo, a type and a colour are required, because people add a whole wardrobe. The size is the one of the label, in one way of writing it, and nothing converts it (`garment.ts`).

A wardrobe is more personal than a collection of sneakers, and following someone does not ask for their agreement. So clothes have their own port, `Clothes`, and their own route, `/v1/clothes`. Whatever shows a collection to others reads `Items`, which only knows sneakers: a new screen cannot show clothes by mistake.

## Considered Options

- **Clothes in `GET /v1/items`, with a field that says what each piece is:** rejected. An app from before the clothes would read a size that is not there, and every reader for others would have to filter them out.
- **A table of clothes apart from the items:** rejected. The photos would need two owners, and an outfit would have to name pieces in two tables.
- **A `kind` column:** not needed. The details that a piece has already say what it is.
- **Showing clothes to people who have followed for some days:** rejected. Anyone can follow, then wait.

## Consequences

- `product_id`, `condition` and `status` can be null, and the database still requires the last two for a piece that has a product.
- A query on `collection_items` that answers someone else joins `sneaker_item_details`, as the feed does.
- `DELETE /v1/items/:itemId` removes any piece.
- A share link shows them only when its owner chooses to: [ADR 0026](0026-a-link-shows-clothes-only-when-its-owner-chooses-them.md).
- Its brand is another decision: [ADR 0025](0025-a-brand-that-the-catalogue-does-not-know-stays-on-its-garment.md).
