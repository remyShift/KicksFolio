import { AppText } from './AppText';

export function ErrorMessage({ content }: { content?: string | null }) {
	if (!content) return null;

	return (
		<AppText
			variant="label-small"
			tone="danger-ink"
			className="text-center"
			testID="error-message"
		>
			{content}
		</AppText>
	);
}
