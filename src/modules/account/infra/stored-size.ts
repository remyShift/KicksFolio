import { convertAnySize, type SizeUnit } from '@/kernel/shoe-size';

const MIN = 7;
const MAX = 48;

/**
 * The table keeps a size without its unit, and refuses the smallest US ones and
 * the largest EU ones: these are stored in the other unit.
 */
export function toStoredSize(size: number, unit: SizeUnit): number {
	if (size >= MIN && size <= MAX) return size;
	return convertAnySize(size, unit, unit === 'US' ? 'EU' : 'US') ?? size;
}
