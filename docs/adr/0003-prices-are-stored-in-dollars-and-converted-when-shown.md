# Prices are stored in dollars, and converted when shown

The estimated value comes from the source of sneakers in dollars, while the price paid was stored as typed, without its currency: switching the settings from euros to dollars could not convert it. Both are now stored in dollars, to the cent. The form reads and shows the price paid in the chosen currency, and the screens convert and round every price (`src/platform/preferences/price.ts`). The rate is fixed in the code.

## Consequences

- An amount typed in euros is converted twice before it shows again. A test checks that every whole amount from 1 to 2,000 € comes back as it was typed.
- The rate drifts from the real one. The prices shown are an order of magnitude, not an account. Changing the rate also changes the euros shown for a price that was paid in euros.
- Prices are shown without decimals: those of a converted price mean nothing.
- An unknown price is `null`, and 0 is the price of a gift: the form of an item saves 0 when it is typed, and `null` when the field is empty.
