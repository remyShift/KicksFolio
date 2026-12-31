import {
	searchUnavailable,
	type SneakerSource,
} from '../domain/sneaker-source';

/** Without a key, only the sneakers already in the catalogue are found. */
export const noSource: SneakerSource = {
	refreshPrice: async () => {},
	bySku: async () => {
		throw searchUnavailable();
	},
	byBarcode: async () => {
		throw searchUnavailable();
	},
	byName: async () => {
		throw searchUnavailable();
	},
};
