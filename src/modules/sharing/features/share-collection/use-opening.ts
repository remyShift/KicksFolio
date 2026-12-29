import { useState } from 'react';

import type { Selection } from './useShareCollection';

/** One opening of the sheet, which outlives it until the sheet has faded out. */
export function useOpening(selection: Selection | null) {
	const isOpen = selection !== null;
	const [opening, setOpening] = useState({
		id: 0,
		selection,
		isOpen,
		hasLeft: false,
	});

	if (isOpen !== opening.isOpen) {
		setOpening(
			isOpen
				? { id: opening.id + 1, selection, isOpen, hasLeft: false }
				: { ...opening, isOpen }
		);
	}

	return {
		id: opening.id,
		selection: opening.selection,
		/** False from the moment the sheet starts to go down. */
		isActive: isOpen && !opening.hasLeft,
		leave: () => setOpening((current) => ({ ...current, hasLeft: true })),
	};
}
