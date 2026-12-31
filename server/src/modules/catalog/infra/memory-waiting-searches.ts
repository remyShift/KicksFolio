import type { Wanted } from '../domain/sneaker-source';
import type { Answer, WaitingSearches } from '../domain/waiting-searches';

type Search = {
	id: string;
	wanted: Wanted;
	state: 'waiting' | 'asked' | Answer;
};

/** For tests. */
export function createMemoryWaitingSearches(): WaitingSearches {
	let all: Search[] = [];

	return {
		async add(wanted) {
			const id = crypto.randomUUID();
			all.push({ id, wanted, state: 'waiting' });
			return id;
		},
		async take(count) {
			const taken = all
				.filter(({ state }) => state === 'waiting')
				.slice(0, count);
			for (const search of taken) search.state = 'asked';
			return taken.map(({ id, wanted }) => ({ id, wanted }));
		},
		async answer(answers) {
			for (const { id, answer } of answers) {
				const search = all.find((one) => one.id === id);
				if (search) search.state = answer;
			}
		},
		stateOf: async (id) => all.find((search) => search.id === id)!.state,
		async remove(id) {
			all = all.filter((search) => search.id !== id);
		},
	};
}
