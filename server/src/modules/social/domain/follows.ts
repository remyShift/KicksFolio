/** Who follows whom. */
export type Follows = {
	/**
	 * False when they already follow this person. Refuses someone who does not exist, and
	 * someone who follows before choosing a username.
	 */
	add(followerId: string, followedId: string): Promise<boolean>;
	/** Does nothing when they do not follow this person. */
	remove(followerId: string, followedId: string): Promise<void>;
	followersOf(accountId: string): Promise<string[]>;
};
