import {
	convertSize,
	Gender,
	guessSizeUnit,
	isSize,
	SizeUnit,
} from '@/kernel/shoe-size';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

const GENDERS: Gender[] = ['men', 'women'];

export const useSizeConversion = () => {
	const { currentUnit } = useSizeUnitStore();

	/**
	 * Null for a size that the chart does not have. A profile does not say men or
	 * women: the men sizes come first, the others exist for women only.
	 */
	const convertToCurrentUnit = (
		size: number,
		originalUnit: SizeUnit
	): number | null => {
		if (originalUnit === currentUnit) return size;
		const gender = GENDERS.find((gender) =>
			isSize(size, originalUnit, gender)
		);
		return gender
			? convertSize(size, originalUnit, currentUnit, gender)
			: null;
	};

	return {
		currentUnit,
		convertToCurrentUnit,
		getOriginalUnit: guessSizeUnit,
	};
};
