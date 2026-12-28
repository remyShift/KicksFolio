import { useSession } from '@/contexts/authContext';
import { useNotifications } from '@/hooks/notifications/useNotifications';
import { type Item, pictureUrls } from '@/modules/collection';
import { askForReviewFromTimeToTime } from '@/support/store-review';
import { NotificationType } from '@/types/notification';

/** Tells the followers about a new item, and asks for a store review from time to time. */
export function useAnnounceItem() {
	const { user } = useSession();
	const { sendNotificationToFollowers } = useNotifications();

	return (item: Item) => {
		void askForReviewFromTimeToTime();

		if (!user) return;
		const { model, brand } = item.details.reference;
		// Sent later, grouped with the next ones. It handles its own failures.
		sendNotificationToFollowers(
			user.id,
			NotificationType.SINGLE_SNEAKER_ADDED,
			{
				type: NotificationType.SINGLE_SNEAKER_ADDED,
				sneaker: {
					id: item.id,
					model,
					brand_name: brand?.name ?? 'Unknown',
					image: pictureUrls(item)[0],
				},
				user_id: user.id,
				username: user.username || '',
				user_avatar: user.profile_picture,
			}
		);
	};
}
