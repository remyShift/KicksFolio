import Toggle from '@/components/ui/buttons/Toggle';
import type { Currency } from '@/platform/preferences/preferences';

interface CurrencyToggleProps {
	onToggle: (newCurrency: Currency) => void;
	currentCurrency: Currency;
}

export default function CurrencyToggle({
	onToggle,
	currentCurrency,
}: CurrencyToggleProps) {
	const handleToggle = (newValue: string) => {
		onToggle(newValue as Currency);
	};

	return (
		<Toggle
			leftValue="USD"
			rightValue="EUR"
			currentValue={currentCurrency}
			onToggle={handleToggle}
			testID="currency-toggle"
			px={3}
		/>
	);
}
