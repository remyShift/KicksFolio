import { createMemoryCollection } from '../../infra/memory-collection';
import { receivePhoto } from './receive-photo';

function setUp() {
	const { photos, age } = createMemoryCollection();
	const saved = new Map<string, Buffer>();
	const files = {
		urlOf: (path: string) => `https://files.test/${path}`,
		save: async (path: string, content: Buffer) => {
			saved.set(path, content);
		},
		remove: async (paths: string[]) => {
			for (const path of paths) saved.delete(path);
		},
	};
	return {
		photos,
		age,
		files,
		saved,
		receive: receivePhoto({ photos, files }),
	};
}

const PICTURE = { content: Buffer.from('picture'), extension: 'png' };

describe('receiving a photo', () => {
	it('keeps the picture under a new name', async () => {
		const { saved, receive } = setUp();

		const { id, url } = await receive('ada', PICTURE);

		expect(url).toBe(`https://files.test/photos/${id}.png`);
		expect(saved.get(`photos/${id}.png`)).toBe(PICTURE.content);
	});

	it('removes the ones that no item took within a day', async () => {
		const { age, saved, receive } = setUp();
		const forgotten = await receive('ada', PICTURE);
		const recent = await receive('ada', PICTURE);
		await age(forgotten.id, 25);
		await age(recent.id, 23);

		const last = await receive('ada', PICTURE);

		expect([...saved.keys()]).toEqual(
			[recent, last].map(({ id }) => `photos/${id}.png`)
		);
	});

	it('leaves no file that nobody could find again', async () => {
		const { photos, age, files, receive } = setUp();
		let path = '';
		files.save = async (tried) => {
			path = tried;
			throw new Error('Storage is down');
		};

		await expect(receive('ada', PICTURE)).rejects.toThrow();

		// The photo is known, so the next cleaning tries its file too.
		await age(path.slice('photos/'.length, -'.png'.length), 25);
		expect(await photos.removeUnused('ada', 1)).toEqual([path]);
	});
});
