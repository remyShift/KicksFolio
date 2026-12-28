import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';

import { ChangelogModal } from './ChangelogModal';
import { currentChangelog } from './changelogs';

/** Nothing when this version has no changelog. */
export function ChangelogMenuItem() {
	const { t } = useTranslation();
	const [changelog] = useState(currentChangelog);
	const [isOpen, setIsOpen] = useState(false);

	if (!changelog) return null;

	return (
		<View className="mb-4">
			<SettingsMenuItem
				icon="sparkles"
				label={t('changelog.title')}
				onPress={() => setIsOpen(true)}
				color="#F27329"
				textColor="#F27329"
				testID="changelog-button"
			/>
			{isOpen && (
				<ChangelogModal
					changelog={changelog}
					onClose={() => setIsOpen(false)}
				/>
			)}
		</View>
	);
}
