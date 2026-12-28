import { Text } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { Image } from 'expo-image';

import { act, screen } from '@testing-library/react-native';

import { ME, renderInApp } from '@/__tests__/support/render-in-app';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
import { usePreferences } from '@/platform/preferences/preferences';

import { Startup } from './Startup';

const PICTURE = 'https://pictures.example.com/me.png';

const start = (dependencies?: Parameters<typeof renderInApp>[1]) =>
	renderInApp(
		<Startup>
			<Text>the app</Text>
		</Startup>,
		dependencies
	);
const wait = (duration: number) =>
	act(async () => jest.advanceTimersByTimeAsync(duration));

describe('Startup', () => {
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());

	it('counts up to 100, then shows the app', async () => {
		await start();
		expect(screen.getByText('Loading...')).toBeOnTheScreen();
		expect(screen.queryByText('the app')).not.toBeOnTheScreen();

		await wait(3000);

		expect(screen.getByText('the app')).toBeOnTheScreen();
		expect(screen.queryByText('Loading...')).not.toBeOnTheScreen();
	});

	it('waits until it knows who is signed in', async () => {
		const sessions = createMemorySessions();
		let answer = () => {};
		await start({
			sessions: {
				...sessions,
				follow: (onChange) => {
					answer = () => onChange('nobody');
					return () => {};
				},
			},
		});

		await wait(10_000);
		expect(screen.getByText('90%')).toBeOnTheScreen();

		await act(async () => answer());
		await wait(1000);
		expect(screen.getByText('the app')).toBeOnTheScreen();
	});

	it('applies the choices of this device first', async () => {
		await AsyncStorage.setItem('app_currency', 'EUR');

		await start();
		await wait(3000);

		expect(usePreferences.getState().currency).toBe('EUR');
	});

	it('gets the pictures ahead', async () => {
		const prefetch = jest.spyOn(Image, 'prefetch').mockResolvedValue(true);

		await start({
			profiles: createMemoryProfiles([{ ...ME, pictureUrl: PICTURE }]),
		});
		await wait(3000);

		expect(prefetch).toHaveBeenCalledTimes(1);
		expect(prefetch.mock.lastCall?.[0]).toContain(PICTURE);
	});
});
