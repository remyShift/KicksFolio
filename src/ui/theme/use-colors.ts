import { useColorScheme } from 'nativewind';

import { palettes } from './tokens';

export type ColorName = keyof typeof palettes.light;

export function useIsDark(): boolean {
	return useColorScheme().colorScheme === 'dark';
}

/** The colors as values, for what takes no class: an icon, a toast, an animation. */
export function useColors(): Record<ColorName, string> {
	return useIsDark() ? palettes.dark : palettes.light;
}
