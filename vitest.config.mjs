import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

const sourceAliasPath = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
	resolve: {
		alias: {
			'@': sourceAliasPath,
		},
	},
	test: {
		include: ['test/**/*.spec.ts'],
		// Tests that start the whole app and hash passwords outlast the 5s default on small runners.
		testTimeout: 30_000,
		hookTimeout: 30_000,
		// No test may ever open the developer's own database or state directory.
		setupFiles: ['test/setup/isolate-data.ts'],
	},
});
