import { Text } from 'react-native';

export function ErrorMessage({ content }: { content?: string | null }) {
	if (!content) return null;

	return (
		<Text
			className="text-red-500 font-open-sans-bold text-sm text-center"
			testID="error-message"
		>
			{content}
		</Text>
	);
}
