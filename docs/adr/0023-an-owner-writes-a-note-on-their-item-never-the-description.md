# An owner writes a note on their item, never the description

The form had one text field, which wrote the description of the reference. When the model was already in the catalogue, the server kept its description and dropped the text without a word. When it was not, everyone who had the model later read what its first owner wrote. The field is now a note, kept in `collection_items.note`: always open, on any item, read by its owner only. The description comes from the catalogue and the search, and nobody types it.

## Considered Options

- **Keeping the description open for a model that the catalogue does not have:** rejected. The app does not know it before saving, so the text could still be dropped.
- **Warning that the description will be replaced:** rejected by the owner. It explains the loss instead of giving the text a place.
- **Showing the note to those who see the collection:** rejected. People write there what they would not say in public. The server names the fields that others see (`toPublicItem`), and the note is not one of them.

## Consequences

- A model added by hand has no description, unless a search completes it later (ADR 0010).
- The note follows its item to another reference: it is about the piece, not the model.
- `Item.note` stays out of `details`, which is public as a whole (ADR 0012).
