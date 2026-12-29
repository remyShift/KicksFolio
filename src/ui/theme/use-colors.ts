import { useColorScheme } from 'nativewind';

import { palettes } from './tokens';

export type ColorName = keyof typeof palettes.light;

/** The colors as values, for what takes no class: an icon, a toast, an animation. */
export function useColors(): Record<ColorName, string> {
	return palettes[useColorScheme().colorScheme ?? 'light'];
}
