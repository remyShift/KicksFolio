import type { SourcedReference, Wanted } from './sneaker-source';

/** What the source said of one search. */
export type Answer =
	| { found: SourcedReference | null }
	| { failure: 'searches_used_up' | 'search_unavailable' };

/** The searches that wait for the next call, shared by every instance of the server. */
export type WaitingSearches = {
	/** Gives the id of the search. */
	add(wanted: Wanted): Promise<string>;
	/** At most `count` of those that nobody asks yet, the oldest first. Nobody else gets them afterwards. */
	take(count: number): Promise<{ id: string; wanted: Wanted }[]>;
	/** Those removed in the meantime are left out. */
	answer(answers: { id: string; answer: Answer }[]): Promise<void>;
	/** `asked` once someone took it, until its answer. */
	stateOf(id: string): Promise<'waiting' | 'asked' | Answer>;
	remove(id: string): Promise<void>;
};
