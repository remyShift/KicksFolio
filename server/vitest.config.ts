import { defineConfig } from 'vitest/config';

export default defineConfig({
	// The `@/` alias, as in the build.
	resolve: { tsconfigPaths: true },
});
