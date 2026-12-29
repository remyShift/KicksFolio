import { create } from 'zustand';

import type { FoundReference } from '@/modules/catalog';
import type { Item, Wish } from '@/modules/collection';

type SheetStep =
	| { name: 'waysToAdd' | 'sku' | 'barcode' }
	/** `sku` is what someone searched without an answer. */
	| { name: 'add'; found: FoundReference | null; sku?: string }
	/** `shown` is what the arrows go through: my own items without it. */
	| { name: 'item'; item: Item; shown?: Item[] }
	| { name: 'edit'; item: Item; shown?: Item[] }
	| { name: 'wish'; wish: Wish; shown: Wish[] };

export type StepNamed<Name extends SheetStep['name']> = Extract<
	SheetStep,
	{ name: Name }
>;

type Sheet = {
	/** Null when the sheet is closed. */
	step: SheetStep | null;
	/** Something typed in the form would be lost by leaving it. */
	hasUnsavedInput: boolean;
	setHasUnsavedInput: (hasUnsavedInput: boolean) => void;
	open: (step: SheetStep) => void;
	close: () => void;
};

/** What the sheet over the screens shows. */
export const useSheet = create<Sheet>((set) => ({
	step: null,
	hasUnsavedInput: false,
	setHasUnsavedInput: (hasUnsavedInput) => set({ hasUnsavedInput }),
	open: (step) => set({ step }),
	close: () => set({ step: null }),
}));
