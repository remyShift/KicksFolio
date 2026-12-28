import { useState } from 'react';

import { View } from 'react-native';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import { useSession } from '@/contexts/authContext';
import { useItems } from '@/modules/collection';
import { useFollowed } from '@/modules/social';

export default function Profile() {
	const { user, refreshUserData } = useSession();
	const { data: items, isError, refetch } = useItems();
	const { refetch: refetchFollowed } = useFollowed();
	const [refreshing, setRefreshing] = useState(false);

	const onRefresh = async () => {
		setRefreshing(true);
		// The feed has no gesture of its own.
		await Promise.all([refreshUserData(), refetch(), refetchFollowed()]);
		setRefreshing(false);
	};

	if (!user) {
		return null;
	}

	return (
		<View className="flex-1 bg-background">
			<ProfileDisplayContainer
				user={user}
				items={items}
				hasFailed={isError}
				refreshing={refreshing}
				onRefresh={onRefresh}
				showSettingsButton={true}
			/>
		</View>
	);
}
