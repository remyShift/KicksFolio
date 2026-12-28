import {
	convertSize,
	formatSize,
	Gender,
	guessSizeUnit,
	SizeUnit,
} from '@/kernel/shoe-size';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';
import { Sneaker } from '@/types/sneaker';

export const useSizeConversion = () => {
	const { currentUnit } = useSizeUnitStore();

	const getSizeForCurrentUnit = (sneaker: Sneaker): number => {
		const size = currentUnit === 'EU' ? sneaker.size_eu : sneaker.size_us;
		return size || 0;
	};

	const formatSizeForDisplay = (sneaker: Sneaker): string =>
		formatSize(getSizeForCurrentUnit(sneaker), currentUnit);

	const convertToCurrentUnit = (
		size: number,
		originalUnit: SizeUnit,
		gender: Gender = 'men'
	): number => convertSize(size, originalUnit, currentUnit, gender);

	return {
		currentUnit,
		getSizeForCurrentUnit,
		formatSizeForDisplay,
		convertToCurrentUnit,
		getOriginalUnit: guessSizeUnit,
	};
};
