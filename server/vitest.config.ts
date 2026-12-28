import { defineConfig } from 'vitest/config';

export default defineConfig({
	// The `@/` alias, as in the build.
	resolve: { tsconfigPaths: true },
	// The contracts of the app run under Jest too, so they import no runner.
	test: { globals: true },
});
