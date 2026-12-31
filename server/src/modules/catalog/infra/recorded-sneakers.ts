import type { SourcedReference } from '../domain/sneaker-source';

/** Ours, not one of a shop: the repository is public. */
const PICTURE =
	'https://raw.githubusercontent.com/remyShift/KicksFolio/master/src/assets/images/placeholder-sneaker.png';

/**
 * All invented, one for each case that a screen must show. A barcode that starts with 2 is
 * kept for the inside of a shop, so no box has one of these.
 */
export const RECORDED_SNEAKERS: SourcedReference[] = [
	{
		brand: { id: 1, name: 'Nike' },
		model: 'Paper Runner',
		sku: 'TEST-001',
		gender: 'men',
		description: 'A runner folded from a single sheet.',
		imageUrl: PICTURE,
		estimatedValue: 120,
		barcodes: ['2000000000015', '2000000000022'],
	},
	{
		brand: { id: 2, name: 'Adidas' },
		model: "Cardboard Court (Women's)",
		sku: 'TEST-002',
		gender: 'women',
		description: 'A court shoe with corrugated sides.',
		imageUrl: PICTURE,
		estimatedValue: 95,
		barcodes: ['2000000000039'],
	},
	{
		brand: { id: 6, name: 'Jordan' },
		model: 'Air Jordan 99 Origami',
		sku: 'TEST-003',
		gender: 'men',
		description: 'It costs a lot, to see a long price.',
		imageUrl: PICTURE,
		estimatedValue: 12_500,
		barcodes: ['2000000000046'],
	},
	{
		brand: { id: 4, name: 'New Balance' },
		model: 'Without a Picture',
		sku: 'TEST-004',
		gender: 'men',
		description: 'The source has no picture of it.',
		imageUrl: null,
		estimatedValue: 80,
		barcodes: ['2000000000053'],
	},
	{
		brand: { id: 7, name: 'Asics' },
		model: 'Without a Price',
		sku: 'TEST-005',
		gender: 'men',
		description: 'Nobody sells it.',
		imageUrl: PICTURE,
		estimatedValue: null,
		barcodes: ['2000000000060'],
	},
	{
		brand: null,
		model: 'Of an Unknown Brand',
		sku: 'TEST-006',
		gender: null,
		description: null,
		imageUrl: PICTURE,
		estimatedValue: 60,
		barcodes: ['2000000000077'],
	},
	{
		brand: { id: 8, name: 'Reebok' },
		model: 'Tracing Paper Mid Retro Premium Anniversary Edition With a Very Long Name',
		sku: 'TEST-007',
		gender: 'women',
		description: 'Its name does not fit on one line.',
		imageUrl: PICTURE,
		estimatedValue: 150,
		barcodes: ['2000000000084'],
	},
];
