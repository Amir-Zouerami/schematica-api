import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

/** OpenAPI document mutations must remain guarded so frontend saves cannot silently overwrite work. */
describe('API document mutation HTTP contract', () => {
	it('keeps every active-document mutation controller on the If-Match and ETag contract', () => {
		const violations = apiDocumentMutationControllers.flatMap((filePath) => {
			const source = readFileSync(filePath, 'utf8');
			const mutationBlocks = extractActiveDocumentMutationBlocks(source);

			if (mutationBlocks.length === 0) {
				return [`${filePath}: no active-document mutation method was detected`];
			}

			return mutationBlocks.flatMap((block, index) => {
				const fileViolations: string[] = [];

				if (!block.includes('parseApiDocumentIfMatchHeader')) {
					fileViolations.push(
						'does not parse If-Match with parseApiDocumentIfMatchHeader',
					);
				}

				if (!block.includes("@Headers('if-match')")) {
					fileViolations.push('does not read the if-match request header');
				}

				if (!documentsRequiredIfMatchSwaggerHeader(block)) {
					fileViolations.push('does not document If-Match as a required Swagger header');
				}

				if (!block.includes("setHeader('ETag'")) {
					fileViolations.push('does not return the next active-document ETag');
				}

				return fileViolations.map(
					(violation) => `${filePath}#mutation-${index + 1}: ${violation}`,
				);
			});
		});

		expect(violations).toEqual([]);
	});
});

function extractActiveDocumentMutationBlocks(source: string): string[] {
	return extractControllerMethodBlocks(source).filter(
		(block) =>
			block.includes('parseApiDocumentIfMatchHeader') ||
			block.includes("setHeader('ETag'") ||
			block.includes('expectedRevision:') ||
			block.includes('expectedCurrentRevision:'),
	);
}

function extractControllerMethodBlocks(source: string): string[] {
	const methodStarts = [...source.matchAll(/^\s*@(Post|Put|Patch|Delete)\b/gmu)].map(
		(match) => match.index,
	);

	return methodStarts.map((start, index) => {
		const end = methodStarts[index + 1] ?? source.length;
		return source.slice(start, end);
	});
}

function documentsRequiredIfMatchSwaggerHeader(block: string): boolean {
	return /@ApiHeader\(\s*\{[\s\S]*?name:\s*['"]If-Match['"][\s\S]*?required:\s*true[\s\S]*?\}\s*\)/u.test(
		block,
	);
}

const apiDocumentMutationControllers = [
	'src/modules/api-components/presentation/api-component-examples.controller.ts',
	'src/modules/api-components/presentation/api-component-objects.controller.ts',
	'src/modules/api-components/presentation/api-components.controller.ts',
	'src/modules/api-documents/presentation/api-documents.controller.ts',
	'src/modules/api-metadata/presentation/api-metadata.controller.ts',
	'src/modules/api-metadata/presentation/api-security-requirements.controller.ts',
	'src/modules/api-metadata/presentation/api-security-schemes.controller.ts',
	'src/modules/api-metadata/presentation/api-servers.controller.ts',
	'src/modules/api-metadata/presentation/api-tags.controller.ts',
	'src/modules/api-operations/presentation/api-operation-callbacks.controller.ts',
	'src/modules/api-operations/presentation/api-operation-security-requirements.controller.ts',
	'src/modules/api-operations/presentation/api-operation-servers.controller.ts',
	'src/modules/api-operations/presentation/api-operations.controller.ts',
	'src/modules/api-paths/presentation/api-paths.controller.ts',
	'src/modules/api-requests/presentation/api-requests.controller.ts',
	'src/modules/api-responses/presentation/api-responses.controller.ts',
	'src/modules/api-webhooks/presentation/api-webhooks.controller.ts',
	'src/modules/imports/presentation/imports.controller.ts',
] as const;
