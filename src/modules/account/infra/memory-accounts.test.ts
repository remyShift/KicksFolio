import { itBehavesLikeAccounts } from './accounts.contract';
import { createMemoryAccounts } from './memory-accounts';

describe('in-memory accounts', () => {
	itBehavesLikeAccounts(async () => {
		const accounts = createMemoryAccounts();
		return {
			accounts,
			linkSentTo: async (email) =>
				accounts.state.resetLinks.findLast(
					(link) => link.email === email
				)?.url ?? null,
		};
	});
});
