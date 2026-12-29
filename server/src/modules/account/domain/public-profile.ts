/** What everyone sees of a profile. Names each field: a new one stays private until it is added here. */
export function toPublicProfile({
	id,
	username,
	pictureUrl,
	instagramUsername,
	isInstagramVisible,
}: {
	id: string;
	username: string;
	pictureUrl: string | null;
	instagramUsername: string | null;
	isInstagramVisible: boolean;
}) {
	return {
		id,
		username,
		pictureUrl,
		instagram: isInstagramVisible ? instagramUsername : null,
	};
}
