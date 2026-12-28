import * as SecureStore from 'expo-secure-store';
import * as StoreReview from 'expo-store-review';

const STORAGE_KEY = 'store_review_data';
const ITEMS_BETWEEN_REQUESTS = 3;
const MS_BETWEEN_REQUESTS = 30 * 24 * 60 * 60 * 1000;
/** Lets the new item appear first. */
const DELAY_MS = 2000;

/** As the previous versions stored it. */
type ReviewLog = {
	sneakersAddedSinceLastRequest: number;
	lastRequestDate?: string;
};

/** To call for each item added. Never fails: a review is a favour. */
export async function askForReviewFromTimeToTime() {
	try {
		const log = await readLog();
		const added = log.sneakersAddedSinceLastRequest;
		await writeLog({ ...log, sneakersAddedSinceLastRequest: added + 1 });

		if (added < ITEMS_BETWEEN_REQUESTS || isRecent(log.lastRequestDate)) {
			return;
		}
		if (!(await StoreReview.isAvailableAsync())) return;

		await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
		await StoreReview.requestReview();
		await writeLog({
			sneakersAddedSinceLastRequest: 0,
			lastRequestDate: new Date().toISOString(),
		});
	} catch {
		// Asked again with the next item.
	}
}

const isRecent = (date?: string) =>
	date !== undefined &&
	Date.now() - new Date(date).getTime() < MS_BETWEEN_REQUESTS;

async function readLog(): Promise<ReviewLog> {
	const stored = await SecureStore.getItemAsync(STORAGE_KEY);
	return stored ? JSON.parse(stored) : { sneakersAddedSinceLastRequest: 0 };
}

const writeLog = (log: ReviewLog) =>
	SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(log));
