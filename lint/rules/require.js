import { ast, defineRule } from '@biomejs/runtime/plugin';

import { refuse } from './report.js';
import { unquote } from './syntax.js';

/** How React Native loads a file that ships with the app. */
const ASSET = /\.(png|jpg|svg|gif|ttf)$/;

export const requiredModule = defineRule({
	query: ast('JS_CALL_EXPRESSION'),
	run(node, { filePath }) {
		if (node.callee?.text.trim() !== 'require') return;
		// A mock factory runs before the imports.
		if (filePath.includes('/__tests__/setup/')) return;
		const [required] = node.arguments?.args ?? [];
		if (required && ASSET.test(unquote(required.text))) return;
		refuse(
			node,
			'Use import: require is for the pictures and fonts of the app.'
		);
	},
});
