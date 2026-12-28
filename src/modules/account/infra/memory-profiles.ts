import { AccountError } from '../domain/accounts';
import type { Profile, Profiles } from '../domain/profiles';

export function createMemoryProfiles(existing: Profile[] = []): Profiles {
	const profiles = new Map(existing.map((profile) => [profile.id, profile]));

	return {
		mine: async (accountId) => profiles.get(accountId) ?? null,
		create: async (accountId, profile) => {
			const isTaken = [...profiles.values()].some(
				({ username }) => username === profile.username
			);
			if (isTaken) throw new AccountError('usernameTaken');
			profiles.set(accountId, {
				...profile,
				id: accountId,
				email: `${accountId}@example.com`,
				pictureUrl: null,
				instagram: null,
				isInstagramVisible: true,
			});
		},
	};
}
