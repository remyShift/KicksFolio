import { useCallback, useEffect, useRef } from 'react';

import { Keyboard } from 'react-native';
import type { KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

/** What the keyboard takes to start moving after the focus, in milliseconds. */
const STARTED = 400;
/** Without any move for this long, the scroll and the keyboard have stopped. */
const STILL = 150;

/**
 * Puts the field being typed in back above the keyboard once everything has
 * stopped. Going from one field to another, with another keyboard, the scroll
 * view may scroll twice or not at all. Asked while it still scrolls, it would
 * start from a wrong position, and push the field out of the screen.
 */
export function useVisibleField() {
	const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
	const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
	/** When the field can be checked at the earliest, null when none waits. */
	const earliestRef = useRef<number | null>(null);

	const cancel = useCallback(() => {
		clearTimeout(timeoutRef.current);
		earliestRef.current = null;
	}, []);
	const wait = useCallback(() => {
		if (earliestRef.current === null) return;
		clearTimeout(timeoutRef.current);
		timeoutRef.current = setTimeout(
			() => {
				earliestRef.current = null;
				scrollRef.current?.assureFocusedInputVisible();
			},
			Math.max(earliestRef.current - Date.now(), STILL)
		);
	}, []);
	const showField = () => {
		earliestRef.current = Date.now() + STARTED;
		wait();
	};

	useEffect(() => {
		const keyboard = Keyboard.addListener('keyboardDidShow', wait);
		return () => {
			keyboard.remove();
			cancel();
		};
	}, [cancel, wait]);

	return {
		showField,
		scrollProps: {
			ref: scrollRef,
			onScroll: wait,
			// The owner looks at something else.
			onScrollBeginDrag: cancel,
		},
		scrollToTop: () => {
			cancel();
			scrollRef.current?.scrollTo({ y: 0 });
		},
	};
}
