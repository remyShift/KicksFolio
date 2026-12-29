import { failureMessage, UnreachableError } from './unreachable';

describe('failureMessage', () => {
	it('blames the connection only when the server cannot be reached', () => {
		expect(failureMessage(new UnreachableError(), 'share.error')).toBe(
			'ui.unreachable'
		);
		expect(failureMessage(new Error('Status 500'), 'share.error')).toBe(
			'share.error'
		);
	});
});
