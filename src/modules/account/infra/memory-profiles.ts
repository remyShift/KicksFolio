import { AccountError } from '../domain/accounts';
import type { Profile, Profiles } from '../domain/profiles';

export function createMemoryProfiles(existing: Profile[] = []): Profiles {
	const profiles = new Map(existing.map((profile) => [profile.id, profile]));

	const refuseTaken = (accountId: string, username?: string) => {
		const isTaken = [...profiles.values()].some(
			(profile) =>
				profile.id !== accountId && profile.username === username
		);
		if (isTaken) throw new AccountError('usernameTaken');
	};

	return {
		mine: async (accountId) => profiles.get(accountId) ?? null,
		create: async (accountId, profile) => {
			refuseTaken(accountId, profile.username);
			profiles.set(accountId, {
				...profile,
				id: accountId,
				email: `${accountId}@example.com`,
				pictureUrl: null,
				instagram: null,
				isInstagramVisible: true,
			});
		},
		change: async (accountId, { pictureUri, ...changes }) => {
			refuseTaken(accountId, changes.username);
			const profile = profiles.get(accountId);
			if (!profile) throw new Error('No profile to change');
			profiles.set(accountId, {
				...profile,
				...changes,
				...(pictureUri && { pictureUrl: pictureUri }),
			});
		},
		remove: async (accountId) => {
			profiles.delete(accountId);
		},
	};
}
