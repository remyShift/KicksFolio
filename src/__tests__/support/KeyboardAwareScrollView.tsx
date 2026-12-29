import { type Ref, useImperativeHandle } from 'react';

import { ScrollView, type ScrollViewProps } from 'react-native';

export const assureFocusedInputVisible = jest.fn();
export const scrollTo = jest.fn();

/** The real one needs the native side. */
export function KeyboardAwareScrollView({
	ref,
	...props
}: ScrollViewProps & { ref?: Ref<unknown> }) {
	useImperativeHandle(ref, () => ({
		assureFocusedInputVisible,
		scrollTo,
		getInnerViewRef: () => ({}),
	}));
	return <ScrollView {...props} />;
}
