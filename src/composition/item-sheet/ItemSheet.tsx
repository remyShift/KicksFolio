import { BottomSheet } from '@/ui/BottomSheet';

import { useSheet } from './sheet';
import { SheetContent } from './SheetContent';

/** Over the screens, shows an item or a wish, and adds or edits an item. */
export function ItemSheet() {
	const { step, close } = useSheet();

	return (
		<BottomSheet isOpen={step !== null} onClose={close} coverage={0.8}>
			<SheetContent />
		</BottomSheet>
	);
}
