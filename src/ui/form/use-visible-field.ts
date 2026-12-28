import { useEffect, useRef } from 'react';

import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

/** What the keyboard and the scroll take to stop, in milliseconds. */
const SETTLED = 400;

/**
 * Puts the field being typed in back above the keyboard once everything has
 * stopped. Going from one field to another, with another keyboard, the scroll
 * view may scroll twice or not at all.
 */
export function useVisibleField() {
	const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
	const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	const cancel = () => clearTimeout(timeoutRef.current);
	useEffect(() => cancel, []);

	const showField = () => {
		cancel();
		timeoutRef.current = setTimeout(
			() => scrollRef.current?.assureFocusedInputVisible(),
			SETTLED
		);
	};

	return { scrollRef, showField };
}
