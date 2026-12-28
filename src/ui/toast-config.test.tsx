import { StyleSheet } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { palettes } from './theme/tokens';
import { toastConfig } from './toast-config';

const { light } = palettes;

describe('toasts', () => {
	it.each([
		['success', light.success],
		['error', light.primary],
		['info', light['info-bright']],
	] as const)('marks a %s with a color of the theme', async (type, color) => {
		const Toast = toastConfig[type];
		await render(
			<Toast {...({ text1: 'Added' } as Parameters<typeof Toast>[0])} />
		);

		expect(screen.getByText('Added')).toBeOnTheScreen();
		const styles = screen.root!.queryAll(
			({ props }) =>
				StyleSheet.flatten(props.style)?.borderLeftColor === color,
			{ includeSelf: true }
		);
		expect(styles).not.toHaveLength(0);
	});
});
