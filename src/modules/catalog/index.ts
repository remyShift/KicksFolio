export type { Brand } from './domain/brand';
export { BRANDS } from './domain/brand';
export type { Reference } from './domain/reference';
export { isSameModel } from './domain/reference';
export type { FoundReference } from './domain/reference-search';
export {
	isSku,
	normalizeSku,
	SearchUnavailable,
} from './domain/reference-search';
export { BarcodeSearch } from './features/search-by-barcode/BarcodeSearch';
export { SkuSearch } from './features/search-by-sku/SkuSearch';
export { CatalogProvider, useReferenceSearch } from './shared/CatalogProvider';
export { useIsSearchPaused } from './shared/use-is-search-paused';
