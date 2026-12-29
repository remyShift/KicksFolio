import { act, renderHook } from '@testing-library/react-native';

import { useOpening } from './use-opening';
import type { Selection } from './useShareCollection';

const ALL: Selection = { choices: {}, count: 2, username: 'collector' };

const setup = (selection: Selection | null) =>
	renderHook(useOpening, { initialProps: selection });

describe('useOpening', () => {
	it('keeps what was shared, for the sheet that fades out', async () => {
		const { result, rerender } = await setup(ALL);

		await rerender(null);

		expect(result.current).toMatchObject({
			selection: ALL,
			isActive: false,
		});
	});

	it('is another opening each time, even for the same thing', async () => {
		const { result, rerender } = await setup(ALL);
		const first = result.current.id;

		await rerender(null);
		expect(result.current.id).toBe(first);

		await rerender(ALL);
		expect(result.current.id).not.toBe(first);
		expect(result.current.isActive).toBe(true);
	});

	it('is over as soon as I leave, until the next opening', async () => {
		const { result, rerender } = await setup(ALL);
		expect(result.current.isActive).toBe(true);

		await act(() => result.current.leave());
		expect(result.current.isActive).toBe(false);

		await rerender(null);
		await rerender(ALL);
		expect(result.current.isActive).toBe(true);
	});

	it('shows nothing before the first opening', async () => {
		const { result } = await setup(null);

		expect(result.current).toMatchObject({
			selection: null,
			isActive: false,
		});
	});
});
