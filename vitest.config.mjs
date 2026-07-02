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
	},
});
