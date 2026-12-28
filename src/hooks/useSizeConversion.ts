import {
	convertSize,
	Gender,
	guessSizeUnit,
	isSize,
	SizeUnit,
} from '@/kernel/shoe-size';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

export const useSizeConversion = () => {
	const { currentUnit } = useSizeUnitStore();

	/** Null for a size that the chart does not have. */
	const convertToCurrentUnit = (
		size: number,
		originalUnit: SizeUnit,
		gender: Gender = 'men'
	): number | null =>
		isSize(size, originalUnit, gender)
			? convertSize(size, originalUnit, currentUnit, gender)
			: null;

	return {
		currentUnit,
		convertToCurrentUnit,
		getOriginalUnit: guessSizeUnit,
	};
};
