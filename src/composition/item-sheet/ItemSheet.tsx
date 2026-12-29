import { BottomSheet } from '@/ui/BottomSheet';

import { useSheet } from './sheet';
import { SheetContent } from './SheetContent';
import { useLeaveForm } from './use-leave-form';

/** Over the screens, shows an item or a wish, and adds or edits an item. */
export function ItemSheet() {
	const { step, close } = useSheet();
	const askToLeave = useLeaveForm();

	return (
		<BottomSheet
			isOpen={step !== null}
			onClose={close}
			askToClose={askToLeave}
			coverage={0.8}
		>
			<SheetContent />
		</BottomSheet>
	);
}
