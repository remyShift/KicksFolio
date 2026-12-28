import { isInSizeRange } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';

export const validateSneakerSize = (val: string) =>
	isInSizeRange(Number(val), usePreferences.getState().sizeUnit);
