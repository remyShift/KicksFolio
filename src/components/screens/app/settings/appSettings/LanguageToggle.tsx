import Toggle from '@/components/ui/buttons/Toggle';
import type { Language } from '@/platform/preferences/preferences';

interface LanguageToggleProps {
	onToggle: (newLanguage: Language) => void;
	currentLanguage: Language;
}

export default function LanguageToggle({
	onToggle,
	currentLanguage,
}: LanguageToggleProps) {
	const handleToggle = (newValue: string) => {
		onToggle(newValue as Language);
	};

	return (
		<Toggle
			leftValue="en"
			rightValue="fr"
			currentValue={currentLanguage}
			onToggle={handleToggle}
			testID="language-toggle"
		/>
	);
}
