import { createMemoryNotifications } from './memory-notifications';
import { itBehavesLikeNotifications } from './notifications.contract';

describe('memory notifications', () => {
	itBehavesLikeNotifications(async () => {
		const notifications = createMemoryNotifications();
		return {
			notifications,
			accountId: 'me',
			follow: async () => notifications.follow('me'),
		};
	});
});
