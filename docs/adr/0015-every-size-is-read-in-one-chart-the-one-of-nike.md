# Every size is read in one chart, the one of Nike

A brand has its own table between US and EU sizes, and nobody types both. The app converts with a single chart, in `src/kernel/shoe-size.ts`, the one of Nike, where a US size has one EU size. Five EU sizes that Nike does not make (37, 39.5, 41.5, 43.5 and 46.5) come after it, as New Balance and Asics read them, so that a pair in one of them can be added.

## Consequences

- A size typed in US becomes the EU size of Nike whatever the brand: 8 US is 41 EU, even for a pair whose box says 41.5.
- An item keeps both sizes as they were converted when it was added (ADR 0002). Changing the chart does not change the items already there.
- A size that is not in the chart is refused.
- The range of the chart, 35 to 50 EU and 3 to 17 US, is written in three other places: the constraints of the database, the error messages in `src/locales/`, and the routes that save an item and a profile (`save-item/route.ts`, `save-profile/route.ts`). Widening it means changing them all.
