import { createMemoryNotifications } from './memory-notifications';
import { itBehavesLikeAnInbox } from './notifications.contract';

describe('in-memory notifications', () => {
	itBehavesLikeAnInbox(async () => ({
		...createMemoryNotifications(),
		ada: 'ada',
		bob: 'bob',
	}));
});
