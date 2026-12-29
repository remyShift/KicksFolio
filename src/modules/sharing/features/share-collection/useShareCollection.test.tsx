import { Alert, Share } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { EVERYTHING } from '../../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from '../../infra/memory-shared-collections';
import { ACCOUNT_ID, sharingWrapper } from '../../shared/sharing-wrapper';
import { useShareCollection } from './useShareCollection';

async function setup() {
	const sharedCollections = createMemorySharedCollections();
	const share = jest.spyOn(sharedCollections, 'share');
	const { result } = await renderHook(() => useShareCollection(), {
		wrapper: sharingWrapper(sharedCollections),
	});
	return { share, shareCollection: result.current };
}

describe('useShareCollection', () => {
	let alert: jest.SpyInstance;
	let openSheet: jest.SpyInstance;
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		jest.clearAllMocks();
		alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
		openSheet = jest.spyOn(Share, 'share').mockResolvedValue({
			action: 'sharedAction',
			activityType: undefined,
		});
	});

	it('shares everything without asking', async () => {
		const { share, shareCollection } = await setup();

		await act(async () =>
			shareCollection({ choices: {}, count: 2, username: 'remy' })
		);

		expect(alert).not.toHaveBeenCalled();
		expect(share).toHaveBeenCalledWith(ACCOUNT_ID, EVERYTHING);
		await waitFor(() => expect(openSheet).toHaveBeenCalledTimes(1));
		const { title, message } = openSheet.mock.calls[0][0];
		expect(title).toContain('@remy');
		expect(message).toContain('Complete collection (2)');
		expect(message).toContain('https://share.test/?token=0');
	});

	it('asks before it shares a part of it', async () => {
		const { share, shareCollection } = await setup();

		await act(async () =>
			shareCollection({
				choices: { size: 42, status: 'selling', brand: undefined },
				count: 1,
				username: 'remy',
			})
		);

		const [, description, [cancel, confirm]] = alert.mock.calls[0];
		expect(description).toContain('1');
		expect(cancel.style).toBe('cancel');
		expect(share).not.toHaveBeenCalled();

		await act(async () => confirm.onPress());

		expect(share).toHaveBeenCalledWith(ACCOUNT_ID, {
			...EVERYTHING,
			sizes: [42],
			statuses: ['selling'],
		});
		await waitFor(() =>
			expect(openSheet.mock.calls[0][0].message).toContain(
				'Filtered collection (1)'
			)
		);
	});

	it('says when the link cannot be made', async () => {
		const { share, shareCollection } = await setup();
		share.mockRejectedValue(new UnreachableError());

		await act(async () =>
			shareCollection({ choices: {}, count: 2, username: 'remy' })
		);

		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({
					type: 'error',
					text2: 'The server does not answer. Check your connection, then try again.',
				})
			)
		);
		expect(openSheet).not.toHaveBeenCalled();
	});
});
