import { createMemoryCollection } from '../../infra/memory-collection';
import { type GarmentToSave, saveGarment } from './save-garment';

const TEE: GarmentToSave = {
	type: 'top',
	color: 'white',
	name: null,
	brand: null,
	isUnbranded: false,
	size: null,
	hasTags: false,
	condition: null,
	status: null,
	pricePaid: null,
	note: null,
	photos: ['one'],
};

it('deletes the photo that a garment lost, once the change is kept', async () => {
	const { clothes, photos } = createMemoryCollection();
	for (const id of ['one', 'two']) {
		await photos.add('ada', { id, path: `${id}.jpg` });
	}
	const events: string[] = [];
	const save = saveGarment({
		brands: { list: async () => [] },
		together: async (work) => {
			const result = await work({ clothes, photos });
			events.push('kept');
			return result;
		},
		files: {
			remove: async (paths) => {
				events.push(...paths);
			},
		},
	});
	const { id } = await save({ ownerId: 'ada' }, TEE);
	events.length = 0;

	await save({ ownerId: 'ada', garmentId: id }, { ...TEE, photos: ['two'] });

	expect(events).toEqual(['kept', 'one.jpg']);
});
