import type { z } from 'zod';

import { HttpError } from './errors';

/** What the request sends, or a 400 that names the refused fields. */
export function parse<Schema extends z.ZodType>(
	schema: Schema,
	value: unknown
): z.output<Schema> {
	const result = schema.safeParse(value);
	if (result.success) return result.data;

	const fields = new Set(
		result.error.issues.map((issue) => issue.path.join('.') || 'body')
	);
	throw new HttpError(
		'invalid_request',
		`Missing or invalid: ${[...fields].join(', ')}.`
	);
}
