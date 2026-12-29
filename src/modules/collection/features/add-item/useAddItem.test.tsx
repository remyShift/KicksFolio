import Toast from 'react-native-toast-message';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { aDraft } from '../../domain/new-item.fixtures';
import { createMemoryItems } from '../../infra/memory-items';
import { collectionWrapper } from '../../shared/render-in-collection';
import { useItems } from '../../shared/use-items';
import { useAddItem } from './useAddItem';

async function setup() {
	const items = createMemoryItems([]);
	const add = jest.spyOn(items, 'add');
	const onItemAdded = jest.fn();
	const { result } = await renderHook(
		() => ({ addItem: useAddItem(), items: useItems().data }),
		{ wrapper: collectionWrapper({ items, onItemAdded }) }
	);
	await waitFor(() => expect(result.current.items).toEqual([]));
	return { result, add, onItemAdded };
}

describe('useAddItem', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('adds the item, refreshes the list and says so', async () => {
		const { result, onItemAdded } = await setup();

		const added = await act(() => result.current.addItem(aDraft()));

		await waitFor(() => expect(result.current.items).toEqual([added]));
		expect(onItemAdded).toHaveBeenCalledWith(added);
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'success',
				text1: expect.stringContaining('Air Max 90'),
			})
		);
	});

	it('says so when the backend fails, and announces nothing', async () => {
		const { result, add, onItemAdded } = await setup();
		add.mockRejectedValue(new UnreachableError());

		await act(async () => {
			await expect(result.current.addItem(aDraft())).rejects.toThrow(
				UnreachableError
			);
		});

		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'error',
				text2: 'The server does not answer. Check your connection, then try again.',
			})
		);
		expect(onItemAdded).not.toHaveBeenCalled();
	});

	it('sends nothing for a size that does not exist', async () => {
		const { result, add } = await setup();
		const draft = aDraft({ size: { value: 17, unit: 'US' } });

		await act(async () => {
			await expect(result.current.addItem(draft)).rejects.toThrow(
				'17 US'
			);
		});

		expect(add).not.toHaveBeenCalled();
	});
});
