import { useState } from 'react';

import { View } from 'react-native';

import { CollectionProfile } from '@/composition/profile/CollectionProfile';
import { useMyProfile, useRefreshMyAccount } from '@/modules/account';
import { useItems } from '@/modules/collection';
import { useRefreshFollows } from '@/modules/social';

export default function Profile() {
	const profile = useMyProfile();
	const refreshMyAccount = useRefreshMyAccount();
	const { data: items, isError, refetch } = useItems();
	const refreshFollows = useRefreshFollows();
	const [refreshing, setRefreshing] = useState(false);

	const onRefresh = async () => {
		setRefreshing(true);
		// My counts, and the feed, which has no gesture of its own.
		await Promise.all([refreshMyAccount(), refetch(), refreshFollows()]);
		setRefreshing(false);
	};

	if (!profile) {
		return null;
	}

	return (
		<View className="flex-1 bg-background">
			<CollectionProfile
				owner={{
					...profile,
					instagram: profile.isInstagramVisible
						? profile.instagram
						: null,
				}}
				items={items}
				hasFailed={isError}
				refreshing={refreshing}
				onRefresh={onRefresh}
				showSettingsButton={true}
			/>
		</View>
	);
}
