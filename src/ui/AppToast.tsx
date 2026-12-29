import { memo } from 'react';

import Toast from 'react-native-toast-message';

import { toastConfig } from './toast-config';

/**
 * A toast shows on the last one that rendered. Without the memo, the one of the
 * app would take it back from an open sheet, for example on a change of theme.
 */
export const AppToast = memo(function AppToast() {
	return <Toast topOffset={60} config={toastConfig} />;
});
