import { useSession } from '@/contexts/authContext';
import { useNotifications } from '@/hooks/notifications/useNotifications';
import { useStoreReview } from '@/hooks/useStoreReview';
import { type Item, pictureUrls } from '@/modules/collection';
import { NotificationType } from '@/types/notification';

const REVIEW_DELAY_MS = 2000;

/** Tells the followers about a new item, and asks for a store review from time to time. */
export function useAnnounceItem() {
	const { user } = useSession();
	const { sendNotificationToFollowers } = useNotifications();
	const { shouldRequestReview, requestReview, incrementSneakerCount } =
		useStoreReview();

	return (item: Item) => {
		incrementSneakerCount();
		if (shouldRequestReview()) setTimeout(requestReview, REVIEW_DELAY_MS);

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
