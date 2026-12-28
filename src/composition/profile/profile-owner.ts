/** Whose collection it is. */
export type ProfileOwner = {
	id: string;
	username: string;
	pictureUrl: string | null;
	/** Null when they keep it private. */
	instagram: string | null;
	/** Missing when they are not known. */
	followers?: number;
	following?: number;
};
