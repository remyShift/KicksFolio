import type { SizeUnit } from '@/kernel/shoe-size';

/** What someone says of themselves. */
export type ProfileToSave = {
	username: string;
	size: number;
	sizeUnit: SizeUnit;
	instagramUsername: string | null;
	isInstagramVisible: boolean;
};

export type Profile = ProfileToSave & { pictureUrl: string | null };

/** My account, as I see it. */
export type Me = {
	id: string;
	email: string;
	/** The one that Google gives. */
	providerPictureUrl: string | null;
	/** Null until I choose a username. */
	profile: Profile | null;
};

export type Profiles = {
	me(accountId: string): Promise<Me | null>;
	/** Refuses the username of someone else, whatever its capitals. */
	save(accountId: string, profile: ProfileToSave): Promise<Profile>;
	isTaken(username: string): Promise<boolean>;
	/** The path of its file. */
	pictureOf(accountId: string): Promise<string | null>;
	/** Gives the path of the previous one. Refuses an account that has no profile yet. */
	changePicture(
		accountId: string,
		path: string | null
	): Promise<string | null>;
};
