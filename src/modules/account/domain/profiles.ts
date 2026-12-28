import type { SizeUnit } from '@/kernel/shoe-size';

/** My own, as I see it. */
export type Profile = {
	id: string;
	email: string;
	username: string;
	size: number;
	sizeUnit: SizeUnit;
	pictureUrl: string | null;
	instagram: string | null;
	isInstagramVisible: boolean;
};

export type NewProfile = Pick<Profile, 'username' | 'size' | 'sizeUnit'>;

/** Only what is given changes. A size comes with its unit. */
export type ProfileChanges = Partial<
	NewProfile & Pick<Profile, 'instagram' | 'isInstagramVisible'>
> & {
	/** On the device. */
	pictureUri?: string;
};

export type Profiles = {
	/** Null when the sign up is not finished. Throws without an answer. */
	mine: (accountId: string) => Promise<Profile | null>;
	/**
	 * Finishes the sign up of an account opened with Google or Apple, with the
	 * picture they give. Throws an `AccountError` when refused.
	 */
	create: (accountId: string, profile: NewProfile) => Promise<void>;
	/** Throws an `AccountError` when refused. */
	change: (accountId: string, changes: ProfileChanges) => Promise<void>;
	/** Deletes the account with all it holds, and ends its session. */
	remove: (accountId: string) => Promise<void>;
};
