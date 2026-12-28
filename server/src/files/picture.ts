import express, { type Request, type Response } from 'express';
import { promisify } from 'node:util';

import { HttpError } from '../http/errors';

/** The app sends pictures of 1200 pixels at most, well under this. Vercel refuses more than 4.5 MB. */
const readBody = promisify(
	express.raw({ type: 'application/octet-stream', limit: '2mb' })
);

/** From the first bytes: the caller could say anything. */
function extensionOf(picture: Buffer) {
	const starts = (bytes: string, at = 0) =>
		picture.toString('latin1', at, at + bytes.length) === bytes;

	if (starts('\xff\xd8\xff')) return 'jpg';
	if (starts('\x89PNG\r\n\x1a\n')) return 'png';
	if (starts('RIFF') && starts('WEBP', 8)) return 'webp';
	return null;
}

/** The picture a request sends, as its whole body. */
export async function receivePicture(req: Request, res: Response) {
	await readBody(req, res);
	const extension = Buffer.isBuffer(req.body) && extensionOf(req.body);
	if (!extension) {
		throw new HttpError(
			'invalid_request',
			'Send a JPEG, PNG or WebP picture as application/octet-stream.'
		);
	}
	return { content: req.body as Buffer, extension };
}
