import { BusinessError } from '../../../../kernel/business-error';
import type { Follows } from '../../domain/follows';

export function follow({
	follows,
	tellFollowed,
}: {
	follows: Pick<Follows, 'add'>;
	/** Never fails: the follow is already saved. */
	tellFollowed: (followerId: string, followedId: string) => Promise<void>;
}) {
	return async (followerId: string, followedId: string) => {
		if (followerId === followedId) {
			throw new BusinessError('invalid', 'Nobody follows themselves.');
		}
		const isNew = await follows.add(followerId, followedId);
		if (isNew) await tellFollowed(followerId, followedId);
	};
}
