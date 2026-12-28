export type { Brand } from './domain/brand';
export { findBrand } from './domain/brand';
export type { Reference } from './domain/reference';
export { isSameModel } from './domain/reference';
export type { FoundReference } from './domain/reference-search';
export { BarcodeSearch } from './features/search-by-barcode/BarcodeSearch';
export { SkuSearch } from './features/search-by-sku/SkuSearch';
export { CatalogProvider } from './shared/CatalogProvider';
