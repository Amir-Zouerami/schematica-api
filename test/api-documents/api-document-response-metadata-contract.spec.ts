import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const activeDocumentModules = [
	'api-components',
	'api-metadata',
	'api-operations',
	'api-paths',
	'api-requests',
	'api-responses',
	'api-webhooks',
] as const;

describe('API document response metadata contract', () => {
	it('exposes ETag metadata in every active-document response body that exposes a revision', () => {
		const violations = activeDocumentResponseDtoFiles.flatMap((filePath) => {
			const source = readFileSync(filePath, 'utf8');
			if (!source.includes('readonly revision!: number;')) return [];
			if (source.includes('readonly etag!: string;')) return [];
			return [`${filePath}: response exposes revision without etag`];
		});

		expect(violations).toEqual([]);
	});

	it('formats ETag metadata from the same revision value in active-document mappers', () => {
		const violations = activeDocumentMapperFiles.flatMap((filePath) => {
			const source = readFileSync(filePath, 'utf8');
			if (!source.includes('revision: result.revision')) return [];
			if (source.includes('formatApiDocumentEtag(result.revision)')) return [];
			return [`${filePath}: mapper exposes revision without matching formatted etag`];
		});

		expect(violations).toEqual([]);
	});
});

const activeDocumentResponseDtoFiles = activeDocumentModules.flatMap((moduleName) =>
	listSourceFiles(`src/modules/${moduleName}/presentation/dto`),
);

const activeDocumentMapperFiles = activeDocumentModules.flatMap((moduleName) =>
	listSourceFiles(`src/modules/${moduleName}/presentation/mappers`),
);

function listSourceFiles(directory: string): string[] {
	return readdirSync(directory)
		.map((name) => join(directory, name))
		.filter((filePath) => statSync(filePath).isFile() && filePath.endsWith('.ts'))
		.sort((left, right) => left.localeCompare(right));
}
