import { Dimensions, StyleSheet, type ViewStyle } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import ScrollingImageRow from './ScrollingImageRow';

const IMAGES = [{ uri: 'one' }, { uri: 'two' }, { uri: 'three' }];
/** What one unit of a class such as `mr-3` is worth. Jest does not apply classes. */
const CLASS_UNIT = 3.5;

type Shown = { props: { className?: string; style?: ViewStyle } };

function widthOf({ props: { className = '', style } }: Shown) {
	const { width, marginRight = 0 } = StyleSheet.flatten(style) ?? {};
	const classMargin = Number(/\bmr-(\d+)/.exec(className)?.[1] ?? 0);
	return Number(width) + Number(marginRight) + classMargin * CLASS_UNIT;
}

const positionOf = (strip: Shown) =>
	StyleSheet.flatten(strip.props.style)?.transform;

const totalWidth = (pictures: Shown[]) =>
	pictures.reduce((sum, picture) => sum + widthOf(picture), 0);

describe('ScrollingImageRow', () => {
	it('starts again exactly where the copy of the first picture is', async () => {
		const { strip, oneSet } = await setup();

		expect(positionOf(strip)).toEqual([{ translateX: -oneSet }]);
	});

	it('still fills a screen wider than its pictures at the end of a turn', async () => {
		const { pictures, oneSet } = await setup();
		const screenWidth = Dimensions.get('window').width;

		expect(screenWidth).toBeGreaterThan(oneSet);
		expect(totalWidth(pictures) - oneSet).toBeGreaterThanOrEqual(
			screenWidth
		);
	});
});

async function setup() {
	await render(<ScrollingImageRow images={IMAGES} direction="right" />);
	const strip = screen.getByTestId('scrolling-strip');
	const pictures = strip.children as unknown as Shown[];
	const oneSet = totalWidth(pictures.slice(0, IMAGES.length));
	return { strip, pictures, oneSet };
}
