import { File } from 'expo-file-system';

import { readPicture } from './read-picture';

const mockContent = new ArrayBuffer(3);
const mockDelete = jest.fn();

jest.mock('expo-file-system', () => {
	const File = jest.fn(() => ({
		arrayBuffer: async () => mockContent,
		delete: mockDelete,
	}));
	return {
		File: Object.assign(File, {
			downloadFileAsync: jest.fn(async (_, copy) => copy),
		}),
		Paths: { cache: 'cache' },
	};
});

describe('readPicture', () => {
	beforeEach(() => jest.clearAllMocks());

	it('reads a picture of the device where it is', async () => {
		expect(await readPicture('/tmp/side.jpg')).toBe(mockContent);

		expect(File).toHaveBeenCalledWith('/tmp/side.jpg');
		expect(mockDelete).not.toHaveBeenCalled();
	});

	it('downloads a picture of the web, and leaves nothing behind', async () => {
		const address = 'https://images.test/found.png';

		expect(await readPicture(address)).toBe(mockContent);

		expect(File.downloadFileAsync).toHaveBeenCalledWith(
			address,
			expect.anything(),
			expect.anything()
		);
		expect(mockDelete).toHaveBeenCalledTimes(1);
	});
});
