# A misspelled name is corrected on the item, not in the catalogue

Correcting the name of an item always moved it to another reference, so one wrong letter cost its SKU and its estimated value, without a word. Now, when the new name is the old one with a few letters wrong (`isMisspelling`), an item that has a SKU or an estimated value stays on its reference, and its name is kept in `collection_items.model_name`. Any other name, another brand or another gender still moves the item to another reference (ADR 0002), and the app asks first when a SKU or a value would be lost.

The mistakes are counted in each word and in the whole name, one for every 8 letters, at least 1 and at most 3. Numbers and Roman numerals must be the same, since the Air Max 90 and 95 are two models.

## Considered Options

- **Correcting the name of the shared reference:** rejected. The mistake of one person would show in the collection of the others.
- **Moving the item to another reference and copying the SKU and the value to it:** rejected. Only the search adds a SKU to the catalogue (ADR 0010), and a SKU belongs to one reference.
- **Counting the mistakes in the whole name only:** rejected. In a long name, "Low" changed to "Mid" passed for a misspelling.

## Consequences

- An item without a SKU nor a value moves even for a misspelled name: it has nothing to lose, and the right model may be in the catalogue with its SKU and its picture.
- One letter can separate two real models, such as "Red" and "Bred". The item then keeps the SKU of the first one, without a question.
- The name of an item can differ from the one of its reference. Someone who wishes it gets the reference, with the name of the catalogue.
