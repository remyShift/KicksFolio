import { useSheet } from '@/composition/item-sheet/sheet';
import { WishlistScreen } from '@/modules/collection';

export default function Wishlist() {
	const openSheet = useSheet(({ open }) => open);

	return (
		<WishlistScreen
			onOpen={(wish, shown) => openSheet({ name: 'wish', wish, shown })}
		/>
	);
}
