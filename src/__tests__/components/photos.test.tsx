import { Alert } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import OptimizedSneakerImage from '@/components/ui/images/OptimizedSneakerImage';
import { PhotoCarousel } from '@/components/ui/images/photoCaroussel/PhotoCarousel';
import i18n from '@/locales/i18n';

describe('the photos of a sneaker', () => {
	it('speaks the language of the app to add a photo', async () => {
		await i18n.changeLanguage('fr');
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		await render(
			<PhotoCarousel
				photos={[]}
				mode="edit"
				height={200}
				onPhotosChange={jest.fn()}
			/>
		);

		await fireEvent.press(screen.getByText('Ajouter une photo'));

		const [title, , buttons] = alert.mock.calls[0];
		expect(title).toBe('Ajouter une photo');
		expect(buttons?.map(({ text }) => text)).toEqual([
			'Choisir dans la galerie',
			'Prendre une photo',
			'Annuler',
		]);
	});

	it('gives a missing picture the size of a picture', async () => {
		await render(<OptimizedSneakerImage width={80} height={60} />);

		expect(screen.getByTestId('empty-slot')).toHaveStyle({
			width: 80,
			height: 60,
		});
	});
});
