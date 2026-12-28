import { AIR_MAX, JORDAN, PEGASUS } from '../domain/item.fixtures';
import { toItem, toLegacySneaker } from './legacy-sneaker';

describe('legacy sneaker', () => {
	it.each([JORDAN, AIR_MAX, PEGASUS])(
		'gives the same item back ($id)',
		(item) => {
			expect(toItem(toLegacySneaker(item))).toEqual(item);
		}
	);

	it('keeps what the edit form reads', () => {
		expect(toLegacySneaker(JORDAN)).toMatchObject({
			id: 'jordan',
			sneaker_id: 'ref-jordan',
			brand_id: 6,
			status_id: 3,
			price_paid: 200,
			size_eu: 42,
			size_us: 8.5,
			images: [
				{ uri: 'https://images.test/jordan.png', type: 'reference' },
				{
					uri: 'https://images.test/jordan-side.jpg',
					type: 'personal',
				},
			],
		});
	});
});
