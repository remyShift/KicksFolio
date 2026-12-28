import { create } from 'zustand';

/** How my collection, my wishlist and other collections are shown. */
export const useDisplayMode = create(() => ({
	mode: 'cards' as 'cards' | 'list',
}));
