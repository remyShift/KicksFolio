import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { SneakersModal } from '@/components/ui/modals/SneakersModal';
import { useSession } from '@/contexts/authContext';
import { CatalogProvider } from '@/modules/catalog';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';
import { useModalStore } from '@/store/useModalStore';
import { SneakerFormData } from '@/validation/sneaker';

// The setup file replaces it.
jest.unmock('@/store/useModalStore');

const FORM: SneakerFormData = {
	model: 'Air Max 90',
	brand_id: '1',
	status_id: '3',
	size: '9,5',
	condition: '8',
	price_paid: '100',
	description: '',
	is_women: true,
	images: [
		{ id: '', uri: 'https://images.test/found.png' },
		{ id: 'temp_1', uri: 'file:///side.jpg' },
	],
};

async function setup(form: Partial<SneakerFormData> = {}, gender = 'men') {
	(useSession as jest.Mock).mockReturnValue({ user: { id: ACCOUNT_ID } });
	useModalStore.setState({
		isVisible: true,
		modalStep: 'addFormDetails',
		sneakerToAdd: { ...FORM, ...form },
		currentSneaker: null,
		errorMsg: '',
		sku: 'CN8490-100',
		gender,
		estimatedValue: 120,
	});
	const items = createMemoryItems([]);
	const add = jest.spyOn(items, 'add');
	await renderInCollection(
		<CatalogProvider search={createMemorySearch([])}>
			<SneakersModal />
		</CatalogProvider>,
		{ items }
	);
	await fireEvent.press(screen.getByTestId('add-button'));
	return { items, add };
}

describe('adding a sneaker', () => {
	it('adds what the form and the search say, then shows it', async () => {
		const { items } = await setup();

		await waitFor(() =>
			expect(useModalStore.getState().modalStep).toBe('view')
		);
		const [added] = await items.ownedBy(ACCOUNT_ID);
		expect(added).toMatchObject({
			condition: 8,
			status: 'stocking',
			pricePaid: 100,
			estimatedValue: 120,
			photos: [{ url: 'file:///side.jpg' }],
			details: {
				size: { EU: 43, US: 9.5 },
				reference: {
					brand: { id: 1, name: 'Nike' },
					model: 'Air Max 90',
					sku: 'CN8490-100',
					gender: 'men',
					imageUrl: 'https://images.test/found.png',
				},
			},
		});
		expect(useModalStore.getState().currentSneaker?.id).toBe(added.id);
	});

	it('stays on the form while it has an error', async () => {
		const { add } = await setup({ model: 'A' });

		await waitFor(() =>
			expect(useModalStore.getState().errorMsg).not.toBe('')
		);
		expect(add).not.toHaveBeenCalled();
	});

	it('stays on the form and says why when the size does not exist', async () => {
		// The form accepts it, the chart for women starts at 4.5.
		const { add } = await setup({ size: '3' }, 'women');

		await waitFor(() =>
			expect(useModalStore.getState().errorMsg).toContain('3 US')
		);
		expect(useModalStore.getState().modalStep).toBe('addFormDetails');
		expect(add).not.toHaveBeenCalled();
	});
});
