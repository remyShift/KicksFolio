# The searches of everyone share one call a second

The free plan of pckt.sh allows one call a second for the whole server, and a search made two. Past four people searching a new sneaker at once, some got an error. A call now answers everyone who waits. Each search writes what it wants in a table, `waiting_searches`, then looks at it until its answer is there. Whoever gets the turn of this second, counted in the database like our other limits (ADR 0013), takes up to 50 searches, asks for all of them in one call and writes the answers. The database holds the queue and the turns because each instance of a serverless function has its own memory.

The free plan also gives 500 credits a month, and a call costs 0.6 whatever the number of sneakers, so the server counts calls, not searches: it stops at 800 over any 31 days, and tells its owner at 50, 75, 80, 90 and 95% of them. The places that the searches leave free in a call go to the prices that are more than 30 days old. The one who sees such a price gets it at once, and does not wait for the new one.

This uses the older route of pckt.sh, which ADR 0010 had rejected: it is the only one that gives whole sneakers, prices and barcodes included, for many SKUs and barcodes in the same call.

## Considered Options

- **Waiting for a free second, with one search a call:** rejected. Ten people at once would wait ten seconds, and each search would still cost its own credits.
- **The newer routes of pckt.sh:** rejected for a search. The one that searches gives neither the price nor the barcodes, and the one that does reads a single sneaker. A search by name still uses the first.
- **Answering at once and completing the sneaker later:** rejected. A box scanned for the first time would show neither a name nor a picture.
- **A queue service, or a task every minute:** rejected. The free plan of Vercel runs a task once a day, and a database woken every minute would use up its free hours.
- **Another source, barcodes.gg:** rejected. It has no free plan, and its terms forbid keeping its data in a catalogue.
- **A paid plan of pckt.sh:** kept for later. More calls a second only change one number.

## Consequences

- The older route is deprecated, without a date. When it goes, new sneakers are no longer found, the app offers to add them by hand, and the logs say `pckt.sh answered 404`. Only `infra/pckt.ts` would change.
- A search waits 10 seconds for its turn at most, and a name 4, since someone is saving their wish. Then it says that the search does not answer. Once a call has asked for it, a search waits for the end of this call, since it is paid.
- An answer holds 100 sneakers and a SKU can have several, hence 50 searches a call. If an answer was ever full, a sneaker left out of it would look unknown.
- When the source fails, everyone in the call gets the same failure, and the old prices are asked again an hour later.
- Prices alone make a call only when 50 of them wait, or when one has waited for more than a day, and only when someone sees an old price. Without visitors, nothing runs.
- A search that its server left behind is removed by the next one, after 30 seconds.
