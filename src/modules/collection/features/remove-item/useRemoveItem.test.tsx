import { Alert, Pressable, Text } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { AIR_MAX, anItem, JORDAN } from '../../domain/item.fixtures';
import { createMemoryItems } from '../../infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { useItems } from '../../shared/use-items';
import { useRemoveItem } from './useRemoveItem';

const onRemoved = jest.fn();

function Items() {
	const { data = [] } = useItems();
	const removeItem = useRemoveItem();

	return data.map(({ id, details }) => (
		<Pressable key={id} onPress={() => removeItem(id, onRemoved)}>
			<Text>{details.reference.model}</Text>
		</Pressable>
	));
}

async function setup() {
	const items = createMemoryItems(
		[JORDAN, AIR_MAX].map((item) =>
			anItem({ ...item, ownerId: ACCOUNT_ID })
		)
	);
	const remove = jest.spyOn(items, 'remove');
	await renderInCollection(<Items />, { items });
	await fireEvent.press(await screen.findByText('Air Jordan 1'));
	return { items, remove };
}

describe('useRemoveItem', () => {
	let alert: jest.SpyInstance;
	let showToast: jest.SpyInstance;

	const confirm = () => act(async () => alert.mock.calls[0][2][1].onPress());

	beforeEach(() => {
		jest.clearAllMocks();
		alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('removes nothing until confirmed', async () => {
		const { remove } = await setup();

		expect(alert.mock.calls[0][2][0].style).toBe('cancel');
		expect(remove).not.toHaveBeenCalled();
	});

	it('removes the item, refreshes the list and says so', async () => {
		await setup();

		await confirm();

		await waitFor(() =>
			expect(screen.queryByText('Air Jordan 1')).toBeNull()
		);
		expect(screen.getByText('Air Max 90')).toBeOnTheScreen();
		await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ type: 'success' })
		);
	});

	it('keeps the item when the backend fails', async () => {
		const { remove } = await setup();
		remove.mockRejectedValue(new UnreachableError());

		await confirm();

		await waitFor(() =>
			expect(showToast).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: 'error',
					text2: 'The server does not answer. Check your connection, then try again.',
				})
			)
		);
		expect(screen.getByText('Air Jordan 1')).toBeOnTheScreen();
		expect(onRemoved).not.toHaveBeenCalled();
	});
});
