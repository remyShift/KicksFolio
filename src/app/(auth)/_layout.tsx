import { Stack } from 'expo-router';

import { SignUpProvider } from '@/modules/account';

export default function AuthLayout() {
	return (
		<SignUpProvider>
			<Stack
				screenOptions={{
					headerShown: false,
				}}
			>
				<Stack.Screen
					name="welcome"
					options={{
						animationTypeForReplace: 'pop',
					}}
				/>
				<Stack.Screen
					name="login"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
				<Stack.Screen
					name="oauth-profile-completion"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
				<Stack.Screen
					name="forgot-password"
					options={{
						animationTypeForReplace: 'pop',
					}}
				/>
				<Stack.Screen
					name="(signup)/sign-up"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
				<Stack.Screen
					name="(signup)/sign-up-second"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
			</Stack>
		</SignUpProvider>
	);
}
