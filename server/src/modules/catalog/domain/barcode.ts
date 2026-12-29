/** A UPC of 12 digits is also read as an EAN of 13, with a zero in front: we keep neither. */
export function normalizeBarcode(barcode: string): string {
	return barcode.replace(/^0+/, '');
}

/** As we keep them, without what cannot be one. */
export function toBarcodes(values: string[]): string[] {
	const barcodes = values
		.filter((value) => /^\d{8,14}$/.test(value))
		.map(normalizeBarcode)
		.filter(Boolean);
	return [...new Set(barcodes)].sort();
}
