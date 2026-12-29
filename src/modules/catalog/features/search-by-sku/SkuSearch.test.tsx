import Toast from 'react-native-toast-message';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { SearchUnavailable } from '../../domain/reference-search';
import { RUNNER } from '../../domain/reference-search.fixtures';
import { createMemorySearch } from '../../infra/memory-search';
import { renderInCatalog } from '../../shared/render-in-catalog';
import { SkuSearch } from './SkuSearch';

async function setup() {
	const search = createMemorySearch([RUNNER]);
	const bySku = jest.spyOn(search, 'bySku');
	const onFound = jest.fn();
	const onUnavailable = jest.fn();
	const onBack = jest.fn();
	await renderInCatalog(
		<SkuSearch
			onFound={onFound}
			onUnavailable={onUnavailable}
			onBack={onBack}
		/>,
		search
	);

	const type = (text: string) =>
		fireEvent.changeText(screen.getByPlaceholderText('CJ5482-100'), text);
	const pressSearch = () =>
		fireEvent.press(screen.getByTestId('search-button'));

	return { bySku, onFound, onUnavailable, onBack, type, pressSearch };
}

describe('SkuSearch', () => {
	it('finds a reference, however the SKU is typed', async () => {
		const { onFound, type, pressSearch } = await setup();

		await type(' test01-001 ');
		await pressSearch();

		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	it('searches from the keyboard too', async () => {
		const { onFound, type } = await setup();

		await type('TEST01-001');
		await fireEvent(
			screen.getByPlaceholderText('CJ5482-100'),
			'submitEditing'
		);

		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	// Left out, Android takes it from the theme of the phone: white on white.
	it('sets the color of what is typed', async () => {
		await setup();

		expect(
			screen.getByPlaceholderText('CJ5482-100').props.className
		).toContain('text-ink');
	});

	it('asks for a SKU', async () => {
		const { bySku, type, pressSearch } = await setup();

		await type('  ');
		await pressSearch();

		expect(screen.getByText('Please enter a SKU.')).toBeOnTheScreen();
		expect(bySku).not.toHaveBeenCalled();
	});

	it('says when nothing matches', async () => {
		const { onFound, type, pressSearch } = await setup();

		await type('NOPE');
		await pressSearch();

		expect(
			await screen.findByText('No data found for this SKU.')
		).toBeOnTheScreen();
		expect(onFound).not.toHaveBeenCalled();
	});

	it('no longer says that it searches once nothing is found', async () => {
		const hideToast = jest.spyOn(Toast, 'hide');
		const { type, pressSearch } = await setup();
		await type('NOPE-000');

		await pressSearch();

		await waitFor(() => expect(hideToast).toHaveBeenCalledTimes(1));
	});

	it('lets me try again after a failure', async () => {
		const showToast = jest.spyOn(Toast, 'show');
		const { bySku, onFound, onUnavailable, type, pressSearch } =
			await setup();
		bySku.mockRejectedValueOnce(new UnreachableError());
		await type('TEST01-001');

		await pressSearch();
		await waitFor(() =>
			expect(screen.getByTestId('search-button')).toBeEnabled()
		);
		expect(onFound).not.toHaveBeenCalled();
		expect(onUnavailable).not.toHaveBeenCalled();
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'error',
				text2: 'The server does not answer. Check your connection, then try again.',
			})
		);
		await pressSearch();

		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	it('gives the SKU back when there is no search for now', async () => {
		const { bySku, onUnavailable, type, pressSearch } = await setup();
		bySku.mockRejectedValueOnce(new SearchUnavailable());
		await type(' test01-001 ');

		await pressSearch();

		await waitFor(() =>
			expect(onUnavailable).toHaveBeenCalledWith('TEST01-001')
		);
	});

	it('goes back', async () => {
		const { onBack } = await setup();

		await fireEvent.press(screen.getByTestId('back-button'));

		expect(onBack).toHaveBeenCalled();
	});
});
