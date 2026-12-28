import { isInSizeRange } from '@/kernel/shoe-size';
import { useSizeUnitStore } from '@/store/useSizeUnitStore';

export const validateSneakerSize = (val: string) =>
	isInSizeRange(Number(val), useSizeUnitStore.getState().currentUnit);
