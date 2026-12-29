import * as SecureStore from 'expo-secure-store';
import * as StoreReview from 'expo-store-review';

import { askForReviewFromTimeToTime } from './store-review';

jest.mock('expo-store-review', () => ({
	isAvailableAsync: jest.fn(),
	requestReview: jest.fn(),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

let stored: string | null;

async function addItems(count: number) {
	for (let added = 0; added < count; added++) {
		const asked = askForReviewFromTimeToTime();
		await jest.advanceTimersByTimeAsync(2000);
		await asked;
	}
}

describe('askForReviewFromTimeToTime', () => {
	beforeEach(() => {
		jest.useFakeTimers();
		stored = null;
		jest.mocked(SecureStore.getItemAsync).mockImplementation(
			async () => stored
		);
		jest.mocked(SecureStore.setItemAsync).mockImplementation(
			async (_, value) => {
				stored = value;
			}
		);
		jest.mocked(StoreReview.isAvailableAsync).mockResolvedValue(true);
	});
	afterEach(() => jest.useRealTimers());

	it('asks once more than three items are added', async () => {
		await addItems(3);
		expect(StoreReview.requestReview).not.toHaveBeenCalled();

		await addItems(1);
		expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);
	});

	it('waits 30 days before it asks again', async () => {
		await addItems(4);

		await addItems(10);
		expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);

		jest.setSystemTime(Date.now() + 30 * DAY_MS);
		await addItems(1);
		expect(StoreReview.requestReview).toHaveBeenCalledTimes(2);
	});

	it('asks later when the store is not available', async () => {
		jest.mocked(StoreReview.isAvailableAsync).mockResolvedValueOnce(false);
		await addItems(4);
		expect(StoreReview.requestReview).not.toHaveBeenCalled();

		await addItems(1);
		expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);
	});

	it('starts again from what cannot be read', async () => {
		stored = 'not json';

		await expect(askForReviewFromTimeToTime()).resolves.toBeUndefined();

		expect(StoreReview.requestReview).not.toHaveBeenCalled();
	});
});
