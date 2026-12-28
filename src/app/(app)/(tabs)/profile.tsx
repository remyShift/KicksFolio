import { useState } from 'react';

import { View } from 'react-native';

import ProfileDisplayContainer from '@/components/screens/app/profile/ProfileDisplayContainer';
import { useSession } from '@/contexts/authContext';
import { useItems } from '@/modules/collection';

export default function Profile() {
	const { user, refreshUserData } = useSession();
	const { data: items, isError, refetch } = useItems();
	const [refreshing, setRefreshing] = useState(false);

	const onRefresh = async () => {
		setRefreshing(true);
		await Promise.all([refreshUserData(), refetch()]);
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
