# A link shows clothes only when its owner chooses them

Only its owner sees a wardrobe in the app (ADR 0024). A share link is the one way to show it: its owner decides to make it, for the people they send it to. So a link now says what it shows in `kinds`: the sneakers, the clothes or both. A link that says nothing shows the sneakers alone, which is what every link made before the clothes meant, and what the app still asks for. The answer keeps `items` for the sneakers and gives the clothes apart, in `clothes`.

`toPublicGarment` names what a visitor reads of a garment, as `toPublicItem` does for a sneaker: neither the price paid, the note nor the date it was added. The brands, the conditions and the statuses that a link keeps apply to both. Its sizes are those of shoes, so they do not hide any garment.

## Considered Options

- **Clothes in every link:** rejected. Someone who shared their sneakers did not agree to show their wardrobe, and a link cannot be taken back.
- **A `kinds` written in the links that exist:** not needed. The meaning of a link without it is in one place, `keepShared`.
- **Clothes among `items`, with a field that says what each piece is:** rejected, for the reason given in ADR 0024: what reads `items` expects the size of a shoe.

## Consequences

- When a link leaves the clothes out, `clothes` is empty, exactly as for someone who has none: a visitor does not learn that there are some.
- The page of a link shows the clothes. The app receives them, but it has no screen for them yet, nor a way to choose them.
