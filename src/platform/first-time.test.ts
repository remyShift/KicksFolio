import AsyncStorage from '@react-native-async-storage/async-storage';

import { isFirstTime } from './first-time';

describe('isFirstTime', () => {
	it('is true once for each name', async () => {
		expect(await isFirstTime('welcome')).toBe(true);
		expect(await isFirstTime('welcome')).toBe(false);
		expect(await isFirstTime('goodbye')).toBe(true);
	});

	it('is false when the storage fails, rather than true every time', async () => {
		jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(
			new Error('disk')
		);

		expect(await isFirstTime('welcome')).toBe(false);
	});
});
