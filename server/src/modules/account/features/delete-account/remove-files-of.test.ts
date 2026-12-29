import { removeFilesOf } from './remove-files-of';

const pathsOf = [
	async (id: string) => [`${id}-one.jpg`, `${id}-two.jpg`],
	async (id: string) => [`${id}.png`],
];

it('removes every file of the account', async () => {
	const files = { remove: vi.fn(async () => {}) };

	await removeFilesOf({ files, pathsOf })('ada');

	expect(files.remove).toHaveBeenCalledExactlyOnceWith([
		'ada-one.jpg',
		'ada-two.jpg',
		'ada.png',
	]);
});

it('fails with the storage, so that the account stays', async () => {
	const error = new Error('Storage is down');
	const files = { remove: vi.fn().mockRejectedValue(error) };

	await expect(removeFilesOf({ files, pathsOf })('ada')).rejects.toBe(error);
});
