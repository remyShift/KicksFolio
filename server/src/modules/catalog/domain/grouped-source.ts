import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../kernel/business-error';
import { freshPrice, noAnswer } from './price';
import type { References } from './references';
import {
	searchesUsedUp,
	searchUnavailable,
	type SneakerCalls,
	type SneakerSource,
	type SourcedReference,
	type Wanted,
} from './sneaker-source';
import type { Answer, WaitingSearches } from './waiting-searches';

type Ports = {
	calls: SneakerCalls;
	waiting: WaitingSearches;
	references: Pick<
		References,
		| 'wantPrice'
		| 'wantedPrices'
		| 'takeWantedPrices'
		| 'keepPrice'
		| 'keepBarcodes'
	>;
	/** Goes on after the answer to the one who waits. */
	inBackground: (work: Promise<unknown>) => void;
	/** Says whether the next call is ours. */
	takeTurn: () => Promise<boolean>;
	/** Between two looks at the answer. */
	pause: () => Promise<void>;
};

type NewPrice = { sku: string; answer: Answer };

/**
 * The source gives 100 sneakers at most, and some SKUs have several: one left out of its
 * answer would look like a sneaker that does not exist.
 */
const LARGEST_CALL = 50;

const LONGEST_WAIT_MS = {
	/** Someone waits in front of their phone. */
	waiting: 10_000,
	/** The answer is paid: it is worth a whole call more, unless its server stopped. */
	asked: 22_000,
};
/** Someone waits for their wish to be saved, not for a search. */
const LONGEST_WAIT_FOR_A_NAME_MS = 4_000;

/** So few searches that no call has a free place: at most one a day is made for the prices. */
const LONGEST_WAIT_OF_A_PRICE_MS = 24 * 3_600_000;

/** Whoever gets the turn asks for all those who wait. */
export function groupedSource({
	calls,
	waiting,
	references,
	inBackground,
	takeTurn,
	pause,
}: Ports): SneakerSource {
	async function search(wanted: Wanted): Promise<SourcedReference | null> {
		const start = Date.now();
		const id = await waiting.add(wanted);
		try {
			return read(await waitForAnswer(id, start));
		} finally {
			await waiting.remove(id);
		}
	}

	async function waitForAnswer(id: string, start: number): Promise<Answer> {
		for (;;) {
			const state = await waiting.stateOf(id);
			if (typeof state === 'object') return state;
			if (Date.now() - start >= LONGEST_WAIT_MS[state]) {
				return { failure: 'search_unavailable' };
			}
			if (state === 'waiting' && (await takeTurn())) {
				await askForEveryone();
			} else {
				await pause();
			}
		}
	}

	async function askForEveryone() {
		const searches = await waiting.take(LARGEST_CALL);
		if (searches.length > 0) {
			inBackground(keepPrices(await callFor(searches)));
		}
	}

	async function refreshPricesIfDue() {
		const old = await references.wantedPrices(LARGEST_CALL);
		const tooLongAgo = Date.now() - LONGEST_WAIT_OF_A_PRICE_MS;
		const isDue =
			old.length === LARGEST_CALL ||
			old.some(({ since }) => since.getTime() < tooLongAgo);
		if (isDue && (await takeTurn())) await keepPrices(await callFor([]));
	}

	/** Answers these searches, and gives the prices found in the places they leave free. */
	async function callFor(
		searches: { id: string; wanted: Wanted }[]
	): Promise<NewPrice[]> {
		// They cost nothing more: a call has one price, whatever the number of sneakers.
		const old = await references.takeWantedPrices(
			LARGEST_CALL - searches.length
		);
		if (searches.length + old.length === 0) return [];

		const answers = await ask([
			...searches.map(({ wanted }) => wanted),
			...old.map((sku) => ({ sku })),
		]);
		await waiting.answer(
			searches.map(({ id }, index) => ({ id, answer: answers[index]! }))
		);
		return old.map((sku, index) => ({
			sku,
			answer: answers[searches.length + index]!,
		}));
	}

	async function keepPrices(prices: NewPrice[]) {
		for (const { sku, answer } of prices) {
			if ('failure' in answer) {
				await references.keepPrice(sku, noAnswer());
				continue;
			}
			const { found } = answer;
			await references.keepPrice(
				sku,
				freshPrice(found?.estimatedValue ?? null)
			);
			if (found) await references.keepBarcodes(sku, found.barcodes);
		}
	}

	/** Never throws: a failure is the answer of everyone who waits. */
	async function ask(wanted: Wanted[]): Promise<Answer[]> {
		try {
			return (await calls.find(wanted)).map((found) => ({ found }));
		} catch (error) {
			if (!(error instanceof BusinessError)) console.error(error);
			const failure = isUsedUp(error)
				? 'searches_used_up'
				: 'search_unavailable';
			return wanted.map(() => ({ failure }));
		}
	}

	async function byName(name: string): Promise<FoundReference[]> {
		const giveUpAt = Date.now() + LONGEST_WAIT_FOR_A_NAME_MS;
		while (!(await takeTurn())) {
			if (Date.now() >= giveUpAt) throw searchUnavailable();
			await pause();
		}
		return calls.byName(name);
	}

	return {
		bySku: (sku) => search({ sku }),
		byBarcode: (barcode) => search({ barcode }),
		byName,
		async refreshPrice(sku) {
			await references.wantPrice(sku);
			inBackground(refreshPricesIfDue());
		},
	};
}

function read(answer: Answer): SourcedReference | null {
	if ('found' in answer) return answer.found;
	throw answer.failure === 'searches_used_up'
		? searchesUsedUp()
		: searchUnavailable();
}

const isUsedUp = (error: unknown) =>
	error instanceof BusinessError && error.reason === 'searches_used_up';
