import type { ComponentProps } from 'react';

import { useTranslation } from 'react-i18next';

import { Icon } from '../Icon';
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
			<Icon name="back" />
		</IconButton>
	);
}
