import { AppState, Linking } from 'react-native';

import { Camera, type PermissionResponse } from 'expo-camera';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { SearchUnavailable } from '../../domain/reference-search';
import { RUNNER } from '../../domain/reference-search.fixtures';
import { createMemorySearch } from '../../infra/memory-search';
import { renderInCatalog } from '../../shared/render-in-catalog';
import { BarcodeSearch } from './BarcodeSearch';

jest.mock('expo-camera', () => ({
	Camera: {
		requestCameraPermissionsAsync: jest.fn(),
		getCameraPermissionsAsync: jest.fn(),
	},
	CameraView: jest.requireActual('react-native').View,
}));

const BARCODE = '0123456789012';

async function setup({ granted = true } = {}) {
	(Camera.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
		granted,
	});
	const search = createMemorySearch([RUNNER], { [BARCODE]: 'TEST01-001' });
	const byBarcode = jest.spyOn(search, 'byBarcode');
	const onFound = jest.fn();
	const onUnavailable = jest.fn();
	await renderInCatalog(
		<BarcodeSearch
			onFound={onFound}
			onUnavailable={onUnavailable}
			onBack={jest.fn()}
		/>,
		search
	);

	const scan = (barcode: string) =>
		act(async () =>
			screen
				.getByTestId('camera')
				.props.onBarcodeScanned({ data: barcode })
		);

	return { byBarcode, onFound, onUnavailable, scan };
}

const NOT_FOUND = 'No data found for this barcode.';

describe('BarcodeSearch', () => {
	it('finds the reference behind a barcode', async () => {
		const { onFound, scan } = await setup();

		await scan(BARCODE);

		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	it('opens the settings of the phone when the camera is refused, then scans', async () => {
		const openSettings = jest
			.spyOn(Linking, 'openSettings')
			.mockResolvedValue();
		const follow = jest.spyOn(AppState, 'addEventListener');
		await setup({ granted: false });

		await fireEvent.press(await screen.findByText('Open settings'));
		expect(openSettings).toHaveBeenCalled();

		jest.mocked(Camera.getCameraPermissionsAsync).mockResolvedValue({
			granted: true,
		} as PermissionResponse);
		const comeBack = follow.mock.lastCall?.[1];
		await act(async () => comeBack?.('active'));

		expect(await screen.findByTestId('camera')).toBeOnTheScreen();
	});

	it('searches an unknown barcode once, however long it is in sight', async () => {
		const { byBarcode, onFound, scan } = await setup();

		await scan('999');
		expect(await screen.findByText(NOT_FOUND)).toBeOnTheScreen();
		await scan('999');
		expect(byBarcode).toHaveBeenCalledTimes(1);

		await scan(BARCODE);
		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	it('writes that nothing was found in white, over the picture of the camera', async () => {
		const { scan } = await setup();

		await scan('999');

		expect((await screen.findByText(NOT_FOUND)).props.className).toContain(
			'text-on-primary'
		);
	});

	it('does not repeat a search that failed', async () => {
		const { byBarcode, onFound, scan } = await setup();
		byBarcode.mockRejectedValueOnce(new Error('offline'));

		await scan('999');
		await screen.findByTestId('camera');
		await scan('999');
		expect(byBarcode).toHaveBeenCalledTimes(1);

		await scan(BARCODE);
		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
	});

	it('reads the barcode of a failed search again a few seconds later', async () => {
		jest.useFakeTimers();
		const { byBarcode, onFound, scan } = await setup();
		byBarcode.mockRejectedValueOnce(new Error('offline'));

		await scan(BARCODE);
		await screen.findByTestId('camera');
		await act(async () => jest.advanceTimersByTime(3000));
		await scan(BARCODE);

		await waitFor(() => expect(onFound).toHaveBeenCalledWith(RUNNER));
		jest.useRealTimers();
	});

	it('goes on without the search when there is none for now', async () => {
		const { byBarcode, onFound, onUnavailable, scan } = await setup();
		byBarcode.mockRejectedValueOnce(new SearchUnavailable());

		await scan(BARCODE);

		await waitFor(() => expect(onUnavailable).toHaveBeenCalledTimes(1));
		expect(onFound).not.toHaveBeenCalled();
	});

	it('explains what to do without the camera', async () => {
		await setup({ granted: false });

		expect(screen.getByText('Camera access denied.')).toBeOnTheScreen();
		expect(screen.queryByTestId('camera')).toBeNull();
	});
});
