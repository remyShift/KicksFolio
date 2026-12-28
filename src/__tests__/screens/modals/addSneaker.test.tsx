import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { SneakersModal } from '@/components/ui/modals/SneakersModal';
import { CatalogProvider } from '@/modules/catalog';
import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import { useModalStore } from '@/store/useModalStore';

import { fillAndBlurInput } from '../../setup';

// The setup file replaces it.
jest.unmock('@/store/useModalStore');

async function findRunner() {
	useModalStore.getState().resetModalData();
	useModalStore.setState({ isVisible: true, modalStep: 'sku' });
	const items = createMemoryItems([]);
	await renderInCollection(
		<CatalogProvider search={createMemorySearch([RUNNER])}>
			<SneakersModal />
		</CatalogProvider>,
		{ items }
	);

	await fireEvent.changeText(
		screen.getByPlaceholderText('CJ5482-100'),
		'test01-001'
	);
	await fireEvent.press(screen.getByTestId('search-button'));
	await screen.findByTestId('next-to-details-button');
	return items;
}

describe('adding a sneaker', () => {
	it('goes from the search to the added sneaker', async () => {
		const items = await findRunner();

		await fireEvent.press(screen.getByTestId('next-to-details-button'));
		await fillAndBlurInput(screen.getByTestId('size-input'), '9.5');
		await fillAndBlurInput(screen.getByTestId('condition-input'), '8');
		await fireEvent.press(screen.getByTestId('add-button'));

		await waitFor(() =>
			expect(useModalStore.getState().modalStep).toBe('view')
		);
		const [added] = await items.ownedBy(ACCOUNT_ID);
		expect(added.details.reference.model).toBe(RUNNER.model);
		expect(useModalStore.getState().currentSneaker?.id).toBe(added.id);
	});

	it('forgets what was found when going back', async () => {
		await findRunner();

		await fireEvent.press(screen.getByTestId('back-button'));

		expect(useModalStore.getState()).toMatchObject({
			modalStep: 'index',
			foundReference: null,
		});
	});
});
