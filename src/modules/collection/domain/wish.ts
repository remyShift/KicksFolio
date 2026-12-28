import type { Reference } from '@/modules/catalog/domain/reference';

/** A reference I want. It has no size, no condition and no photo of its own. */
export type Wish = {
	reference: Reference;
	addedAt: string;
};

export function isWished(wishes: Wish[], referenceId: string): boolean {
	return wishes.some((wish) => wish.reference.id === referenceId);
}

export function sortByModel(wishes: Wish[]): Wish[] {
	return [...wishes].sort((a, b) =>
		a.reference.model.localeCompare(b.reference.model)
	);
}
