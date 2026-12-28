import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, fireEvent, screen } from '@testing-library/react-native';

import SneakersModalWrapper from '@/components/screens/app/SneakersModalWrapper';
import { CatalogProvider } from '@/modules/catalog';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import { toItem, toLegacySneaker } from '@/modules/collection';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import { useModalStore } from '@/store/useModalStore';

import { mockSneaker } from './modalSetup';

// The setup file replaces them.
jest.unmock('@/store/useModalStore');
jest.unmock('@/hooks/ui/useToast');

describe('SneakersModalWrapper', () => {
	it('tells that the sneaker is deleted, though the sheet is closed', async () => {
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		const mine = toItem({ ...mockSneaker, user_id: ACCOUNT_ID });
		await renderInCollection(
			<CatalogProvider search={createMemorySearch([])}>
				<SneakersModalWrapper />
				<Toast />
			</CatalogProvider>,
			{ items: createMemoryItems([mine]) }
		);
		await act(async () =>
			useModalStore.setState({
				isVisible: true,
				modalStep: 'edit',
				currentSneaker: toLegacySneaker(mine),
			})
		);

		await fireEvent.press(await screen.findByTestId('delete-button'));
		const [, confirm] = alert.mock.calls[0][2] ?? [];
		await act(async () => confirm.onPress?.());

		expect(await screen.findByText(/Sneaker deleted/)).toBeOnTheScreen();
		expect(screen.queryByTestId('sneakers-modal')).toBeNull();
	});
});
