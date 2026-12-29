import { BusinessError } from '../../../../kernel/business-error';
import { changePicture } from './change-picture';

const PICTURE = { content: Buffer.from('picture'), extension: 'png' };

/** Ada has a picture, Bob has not chosen a username yet. */
function setUp() {
	const pictures = new Map<string, string | null>([['ada', 'old.png']]);
	const saved = new Map<string, Buffer>([['old.png', Buffer.from('old')]]);
	const files = {
		urlOf: (path: string) => `https://files.test/${path}`,
		save: async (path: string, content: Buffer) => {
			saved.set(path, content);
		},
		remove: async (paths: string[]) => {
			for (const path of paths) saved.delete(path);
		},
	};
	const profiles = {
		async changePicture(accountId: string, path: string | null) {
			const previous = pictures.get(accountId);
			if (previous === undefined) {
				throw new BusinessError(
					'not_found',
					'Choose a username first.'
				);
			}
			pictures.set(accountId, path);
			return previous;
		},
	};
	return { pictures, saved, change: changePicture({ profiles, files }) };
}

describe('changing my picture', () => {
	it('replaces the old one, under a new name', async () => {
		const { pictures, saved, change } = setUp();

		const url = await change('ada', PICTURE);

		const path = pictures.get('ada')!;
		expect(path).toMatch(/^profiles\/[\w-]{36}\.png$/);
		expect(url).toBe(`https://files.test/${path}`);
		expect([...saved]).toEqual([[path, PICTURE.content]]);
	});

	it('removes it', async () => {
		const { pictures, saved, change } = setUp();

		expect(await change('ada', null)).toBeNull();

		expect(pictures.get('ada')).toBeNull();
		expect(saved.size).toBe(0);
	});

	it('leaves no file when it is refused', async () => {
		const { saved, change } = setUp();

		await expect(change('bob', PICTURE)).rejects.toMatchObject({
			reason: 'not_found',
		});

		expect([...saved.keys()]).toEqual(['old.png']);
	});
});
