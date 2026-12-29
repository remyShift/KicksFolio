# An item, a reference and a wish are three things

One type, `Sneaker`, stood for a model of the catalogue, a pair someone owns and a pair someone wants. The wishlist showed made-up pairs of size 0 and condition 0, and changing the model of a pair rewrote the catalogue for everyone who owned it. There are now three types. A `Reference` is a model of the catalogue, shared by everyone. An `Item` is one piece I own, with its condition, its status, its photos and the price I paid. A `Wish` is a reference I want, and has none of these.

An owner never changes a reference: when they correct the brand, the model or the gender of an item, the item moves to another reference, found or created (`changed-item.ts`). A spelling mistake is the exception (ADR 0020).

It is an `Item`, not a pair, because clothes will come. What only a sneaker has (reference, size, original box, deadstock) is in `SneakerDetails`, and the database follows: `products` and `collection_items` hold what any piece has, `sneaker_details` and `sneaker_item_details` the rest.

## Considered Options

- **Naming everything `Pair` and renaming when clothes come:** rejected. The rename would go through the whole code, while the general name costs nothing now.
- **A `kind` column, a table of clothes or an `outfits` context now:** rejected. They are simple to add with the feature that needs them, and until then nobody can check them.
- **Letting an owner correct the shared reference:** rejected. The mistake of one person would show in the collection of the others.

## Consequences

- An item that moves to another reference loses its SKU and its estimated value, which were those of the previous model.
- Owning the same reference twice is allowed: these are two items.
- Every item must have a product today. The link becomes optional when clothes come, since a T-shirt often has no reference.
- Both sizes of a sneaker are kept, EU and US, because one EU size can match several US ones.
