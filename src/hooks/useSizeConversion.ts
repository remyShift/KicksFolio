import { convertAnySize, guessSizeUnit, SizeUnit } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';

export const useSizeConversion = () => {
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);

	const convertToCurrentUnit = (size: number, originalUnit: SizeUnit) =>
		convertAnySize(size, originalUnit, currentUnit);

	return {
		currentUnit,
		convertToCurrentUnit,
		getOriginalUnit: guessSizeUnit,
	};
};
