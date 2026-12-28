import * as SecureStore from 'expo-secure-store';

import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import { ChangelogMenuItem } from './ChangelogMenuItem';
import { ChangelogOnUpdate } from './ChangelogOnUpdate';
import { CHANGELOGS } from './changelogs';

let mockVersion: string;

jest.mock('expo-constants', () => {
	const actual = jest.requireActual('expo-constants');
	const constants = Object.create(actual.default, {
		expoConfig: { get: () => ({ version: mockVersion }) },
	});
	return { ...actual, __esModule: true, default: constants };
});

const [{ version, slides }] = CHANGELOGS;
const heading = `Version ${version}`;

const setSeen = (seen: string | null) =>
	jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(seen);

beforeEach(() => {
	mockVersion = version;
});

describe('ChangelogOnUpdate', () => {
	it('opens after an update, and remembers that it was closed', async () => {
		setSeen('1.0.0');
		await render(<ChangelogOnUpdate />);
		expect(await screen.findByText(heading)).toBeOnTheScreen();

		await fireEvent.press(screen.getByTestId('close-changelog'));

		expect(screen.queryByText(heading)).toBeNull();
		expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
			'lastSeenChangelogVersion',
			version
		);
	});

	it.each([
		['was already seen', version, version],
		['does not exist for this version', '0.0.0', null],
	])('stays closed when the changelog %s', async (_, installed, seen) => {
		mockVersion = installed;
		setSeen(seen);

		await render(<ChangelogOnUpdate />);
		await act(async () => {});

		expect(screen.queryByText(/^Version/)).toBeNull();
	});
});

describe('ChangelogMenuItem', () => {
	it('goes through the slides, then closes', async () => {
		await render(<ChangelogMenuItem />);
		await fireEvent.press(screen.getByText("What's new"));
		expect(screen.queryByText('Previous')).toBeNull();

		for (let slide = 1; slide < slides.length; slide++) {
			await fireEvent.press(screen.getByText('Next'));
		}
		expect(screen.getByText('Previous')).toBeOnTheScreen();
		await fireEvent.press(screen.getByText('Start'));

		await waitFor(() => expect(screen.queryByText(heading)).toBeNull());
	});

	it('is not there without a changelog', async () => {
		mockVersion = '0.0.0';

		await render(<ChangelogMenuItem />);

		expect(screen.queryByText("What's new")).toBeNull();
	});
});
