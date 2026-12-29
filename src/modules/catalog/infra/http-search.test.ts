import { type Server, ServerError } from '@/platform/server';

import { SearchUnavailable } from '../domain/reference-search';
import { createHttpSearch } from './http-search';

const searchWith = (error: Error) => {
	const call = async () => {
		throw error;
	};
	return createHttpSearch({ call } as unknown as Server);
};

describe('HTTP search', () => {
	it.each(['search_unavailable', 'too_many_requests'])(
		'has no search for now when the server says "%s"',
		async (code) => {
			const search = searchWith(new ServerError(code, ''));

			await expect(search.bySku('TEST01-001')).rejects.toBeInstanceOf(
				SearchUnavailable
			);
			await expect(
				search.byBarcode('0123456789012')
			).rejects.toBeInstanceOf(SearchUnavailable);
		}
	);

	it.each([new ServerError('internal', ''), new TypeError('offline')])(
		'leaves the other failures as they are: %s',
		async (error) => {
			await expect(searchWith(error).bySku('TEST01-001')).rejects.toBe(
				error
			);
		}
	);

	it('is paused when the server says so', async () => {
		const call = jest.fn().mockResolvedValue({ isPaused: true });
		const search = createHttpSearch({ call } as unknown as Server);

		expect(await search.isPaused()).toBe(true);

		expect(call).toHaveBeenCalledWith('GET', '/v1/references/search/pause');
	});
});
