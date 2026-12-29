import { render, screen } from '@testing-library/react-native';

import { AppText } from './AppText';

describe('AppText', () => {
	it('is a small text in ink unless told otherwise', async () => {
		await render(<AppText>Jordan 1</AppText>);

		expect(screen.getByText('Jordan 1').props.className).toBe(
			'font-open-sans text-sm text-ink'
		);
	});

	it('takes the look of its variant and the color of its tone', async () => {
		await render(
			<AppText variant="title" tone="primary">
				12 pairs
			</AppText>
		);

		expect(screen.getByText('12 pairs').props.className).toBe(
			'font-open-sans-bold text-lg text-primary'
		);
	});

	it.each([
		['heading', 'font-open-sans-bold text-xl'],
		['body', 'font-open-sans text-base'],
	] as const)('has a look for a %s', async (variant, look) => {
		await render(<AppText variant={variant}>Jordan 1</AppText>);

		expect(screen.getByText('Jordan 1').props.className).toBe(
			`${look} text-ink`
		);
	});

	it('keeps the layout and the props of the screen', async () => {
		await render(
			<AppText className="mt-2" numberOfLines={1} testID="model">
				Air Max
			</AppText>
		);

		expect(screen.getByTestId('model').props).toMatchObject({
			className: 'font-open-sans text-sm text-ink mt-2',
			numberOfLines: 1,
		});
	});
});
