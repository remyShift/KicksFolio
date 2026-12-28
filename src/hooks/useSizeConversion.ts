import {
	convertSize,
	Gender,
	guessSizeUnit,
	SizeUnit,
} from '@/kernel/shoe-size';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

export const useSizeConversion = () => {
	const { currentUnit } = useSizeUnitStore();

	const convertToCurrentUnit = (
		size: number,
		originalUnit: SizeUnit,
		gender: Gender = 'men'
	): number => convertSize(size, originalUnit, currentUnit, gender);

	return {
		currentUnit,
		convertToCurrentUnit,
		getOriginalUnit: guessSizeUnit,
	};
};
