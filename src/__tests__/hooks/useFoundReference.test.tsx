import { renderHook } from '@testing-library/react-native';

import { useFoundReference } from '@/components/ui/modals/SneakersModal/hooks/useFoundReference';
import { useModalStore } from '@/store/useModalStore';

jest.unmock('@/store/useModalStore');

describe('useFoundReference', () => {
	it('opens the add form with what the search found', async () => {
		const { result } = await renderHook(() => useFoundReference());

		result.current({
			brand: null,
			model: 'XT-6',
			sku: null,
			gender: null,
			description: null,
			imageUrl: 'https://images.test/xt6.jpg',
			estimatedValue: 180,
		});

		expect(useModalStore.getState()).toMatchObject({
			modalStep: 'addFormImages',
			fetchedSneaker: {
				model: 'XT-6',
				brand: 'Other',
				sku: '',
				gender: '',
				description: '',
				estimated_value: 180,
				image: { uri: 'https://images.test/xt6.jpg' },
			},
		});
	});
});
