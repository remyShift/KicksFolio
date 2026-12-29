import { toPublicProfile } from './public-profile';

const ADA = {
	id: 'ada',
	username: 'ada_90',
	size: 42,
	sizeUnit: 'EU' as const,
	pictureUrl: 'https://files.test/ada.png',
	instagramUsername: 'ada.kicks',
	isInstagramVisible: true,
};

it('shows neither the size nor anything else that nobody chose to show', () => {
	expect(toPublicProfile(ADA)).toEqual({
		id: 'ada',
		username: 'ada_90',
		pictureUrl: 'https://files.test/ada.png',
		instagram: 'ada.kicks',
	});
});

it('hides an Instagram account kept private', () => {
	const kept = { ...ADA, isInstagramVisible: false };

	expect(toPublicProfile(kept).instagram).toBeNull();
});
