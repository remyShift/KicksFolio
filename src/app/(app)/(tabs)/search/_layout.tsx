import { Stack } from 'expo-router';

export const unstable_settings = {
	anchor: 'index',
};

export default function SearchLayout() {
	return (
		<Stack
			screenOptions={{
				headerShown: false,
			}}
		>
			<Stack.Screen
				name="index"
				options={{
					headerShown: false,
				}}
			/>
			<Stack.Screen
				name="[userId]"
				options={{
					headerShown: false,
				}}
			/>
		</Stack>
	);
}
