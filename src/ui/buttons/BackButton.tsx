import type { ComponentProps } from 'react';

import { useTranslation } from 'react-i18next';

import Ionicons from '@expo/vector-icons/Ionicons';

import { IconButton } from './IconButton';

type BackButtonProps = Pick<
	ComponentProps<typeof IconButton>,
	'onPress' | 'hasBorder' | 'isTransparent'
>;

export function BackButton({ hasBorder = true, ...props }: BackButtonProps) {
	const { t } = useTranslation();

	return (
		<IconButton
			label={t('ui.buttons.back')}
			hasBorder={hasBorder}
			testID="back-button"
			{...props}
		>
			<Ionicons name="arrow-back" size={24} color="black" />
		</IconButton>
	);
}
