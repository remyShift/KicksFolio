import { useEffect, useState } from 'react';

import * as SecureStore from 'expo-secure-store';

import { ChangelogModal } from './ChangelogModal';
import { currentChangelog } from './changelogs';

const STORAGE_KEY = 'lastSeenChangelogVersion';

/** Opens by itself, once per version that has a changelog. */
export function ChangelogOnUpdate() {
	const [changelog] = useState(currentChangelog);
	const [isOpen, setIsOpen] = useState(false);

	useEffect(() => {
		if (!changelog) return;
		SecureStore.getItemAsync(STORAGE_KEY)
			.then((seen) => setIsOpen(seen !== changelog.version))
			// Better not shown than shown at every start.
			.catch(() => {});
	}, [changelog]);

	if (!changelog || !isOpen) return null;

	return (
		<ChangelogModal
			changelog={changelog}
			onClose={() => {
				setIsOpen(false);
				SecureStore.setItemAsync(STORAGE_KEY, changelog.version).catch(
					() => {}
				);
			}}
		/>
	);
}
