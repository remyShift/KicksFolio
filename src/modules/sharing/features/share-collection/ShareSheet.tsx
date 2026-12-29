import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/ui/AppText';
import { BottomSheet } from '@/ui/BottomSheet';
import { MainButton } from '@/ui/buttons/MainButton';

import { DEFAULT_LIFETIME, LINK_LIFETIMES } from '../../domain/link-lifetime';
import {
	isPartial,
	type Selection,
	useShareCollection,
} from './useShareCollection';

export type { Selection };

type ShareSheetProps = {
	/** Null while nothing is being shared. */
	selection: Selection | null;
	onClose: () => void;
};

/** Asks how long the link works, then shares my collection. */
export function ShareSheet({ selection, onClose }: ShareSheetProps) {
	return (
		<BottomSheet isOpen={selection !== null} onClose={onClose}>
			{selection && (
				<ShareOptions selection={selection} onShared={onClose} />
			)}
		</BottomSheet>
	);
}

type ShareOptionsProps = { selection: Selection; onShared: () => void };

function ShareOptions({ selection, onShared }: ShareOptionsProps) {
	const { t } = useTranslation();
	const { bottom } = useSafeAreaInsets();
	const [lifetime, setLifetime] = useState(DEFAULT_LIFETIME);
	const { mutate, isPending } = useShareCollection(selection, onShared);

	return (
		<View
			className="px-2 pt-5 gap-6"
			style={{ paddingBottom: bottom + 20 }}
		>
			<AppText variant="heading" className="text-center">
				{t('share.sheet.title')}
			</AppText>

			{isPartial(selection) && (
				<AppText className="text-center">
					{t('share.sheet.filtered', { total: selection.count })}
				</AppText>
			)}

			<View className="gap-3">
				<AppText variant="label">{t('share.sheet.lifetime')}</AppText>
				<View
					className="flex-row flex-wrap gap-2"
					accessibilityRole="radiogroup"
				>
					{LINK_LIFETIMES.map((choice) => {
						const isChosen = choice === lifetime;
						return (
							<Pressable
								key={choice}
								className={`px-4 py-3 rounded-lg active:opacity-20 ${isChosen ? 'bg-primary' : 'bg-fill'}`}
								onPress={() => setLifetime(choice)}
								accessibilityRole="radio"
								accessibilityState={{ checked: isChosen }}
							>
								<AppText
									variant="label-small"
									tone={isChosen ? 'on-primary' : 'ink'}
								>
									{t(`share.sheet.lifetimes.${choice}`)}
								</AppText>
							</Pressable>
						);
					})}
				</View>
			</View>

			<MainButton
				content={t('share.sheet.share')}
				onPress={() => mutate(lifetime)}
				isDisabled={isPending}
				isWide
			/>
		</View>
	);
}
