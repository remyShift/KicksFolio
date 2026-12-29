import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/ui/AppText';
import { BottomSheet } from '@/ui/BottomSheet';
import { MainButton } from '@/ui/buttons/MainButton';

import { DEFAULT_LIFETIME, LINK_LIFETIMES } from '../../domain/link-lifetime';
import { useOpening } from './use-opening';
import {
	isPartial,
	type Selection,
	useShareCollection,
} from './useShareCollection';

export type { Selection };

const MARGIN_BELOW = 20;

type ShareSheetProps = {
	/** Null while nothing is being shared. */
	selection: Selection | null;
	onClose: () => void;
};

/** Asks how long the link works, then shares my collection. */
export function ShareSheet({ selection, onClose }: ShareSheetProps) {
	const opening = useOpening(selection);

	return (
		<BottomSheet
			isOpen={selection !== null}
			onClose={onClose}
			onClosing={opening.leave}
		>
			{opening.selection && (
				<ShareOptions
					key={opening.id}
					selection={opening.selection}
					isActive={opening.isActive}
					onShared={onClose}
				/>
			)}
		</BottomSheet>
	);
}

type ShareOptionsProps = {
	selection: Selection;
	/** False once I left. */ isActive: boolean;
	onShared: () => void;
};

function ShareOptions({ selection, isActive, onShared }: ShareOptionsProps) {
	const { t } = useTranslation();
	const { bottom } = useSafeAreaInsets();
	const [lifetime, setLifetime] = useState(DEFAULT_LIFETIME);
	const { mutate, isPending } = useShareCollection(selection, {
		isActive,
		onShared,
	});

	return (
		<View
			className="px-2 pt-5 gap-6"
			style={{ paddingBottom: bottom + MARGIN_BELOW }}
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
