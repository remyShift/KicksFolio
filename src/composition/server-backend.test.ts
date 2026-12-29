import * as SecureStore from 'expo-secure-store';

import { waitFor } from '@testing-library/react-native';

import { createServerBackend } from './server-backend';

const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

const NO_FILTER = { brands: [], sizes: [], conditions: [], statuses: [] };
const COOKIE = 'better-auth.session_token=ada';

/** The app launched on a phone that keeps `cookie`, with a server that gives `answer`. */
function launch(cookie: string | null, answer: Response) {
	jest.mocked(SecureStore.getItem).mockReturnValueOnce(cookie);
	const fetch = jest.fn().mockResolvedValue(answer);
	globalThis.fetch = fetch;
	return { backend: createServerBackend('https://server.test'), fetch };
}

describe('the app on our own server', () => {
	it('finds the session of the last visit', async () => {
		const { backend, fetch } = launch(
			COOKIE,
			new Response(JSON.stringify({ id: 'ada' }))
		);
		const onChange = jest.fn();

		backend.sessions.follow(onChange);

		await waitFor(() =>
			expect(onChange).toHaveBeenCalledWith({ accountId: 'ada' })
		);
		expect(fetch).toHaveBeenCalledWith(
			'https://server.test/v1/me',
			expect.objectContaining({
				headers: expect.objectContaining({ cookie: COOKIE }),
			})
		);
	});

	it('keeps nothing on the phone after signing out', async () => {
		const { backend } = launch(
			COOKIE,
			new Response('{}', {
				headers: {
					'set-cookie': 'better-auth.session_token=; Max-Age=0',
				},
			})
		);

		await backend.sessions.signOut();

		expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
			'session-cookie'
		);
	});

	it('opens an issue with the device on one line', async () => {
		const { backend, fetch } = launch(
			null,
			new Response('{"number":42}', { status: 201 })
		);

		await backend.openIssue({
			title: 'Photos upside down',
			description: 'It happens after a rotation.',
			device: 'iPhone 17, iOS 26.0\nKicksFolio 1.1.0 (42)',
		});

		const [url, { body }] = fetch.mock.calls[0];
		expect(url).toBe('https://server.test/v1/bug-reports');
		expect(JSON.parse(body)).toEqual({
			title: 'Photos upside down',
			description: 'It happens after a rotation.',
			device: 'iPhone 17, iOS 26.0, KicksFolio 1.1.0 (42)',
		});
	});

	it('sends links that open in the app or in a browser', async () => {
		const { backend } = launch(
			COOKIE,
			new Response(JSON.stringify({ token: 'abc' }))
		);

		expect(
			await backend.sharedCollections.share('ada', NO_FILTER, 'week')
		).toBe('https://share.kicksfolio.com/shared.html?token=abc');
	});
});
