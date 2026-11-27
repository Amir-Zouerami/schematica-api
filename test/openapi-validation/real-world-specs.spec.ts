import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import type { EnvService } from '@/platform/config/env.service';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';

const fixtureNames = ['petstore.yaml', 'api-with-examples.yaml'] as const;

function createUseCase(): ParseOpenApiDocumentUseCase {
	const env = { validationPolicy: 'warn' } as Pick<EnvService, 'validationPolicy'> as EnvService;
	return new ParseOpenApiDocumentUseCase(
		new JsonOpenApiParserService(),
		new YamlOpenApiParserService(),
		new BasicOpenApiNormalizerService(),
		new BasicOpenApiStructuralValidatorService(),
		new SpectralOpenApiLinterService(),
		new EnvOpenApiLintPolicyEvaluatorService(env),
	);
}

function readFixture(name: string): string {
	return readFileSync(resolve(__dirname, '../fixtures/openapi', name), 'utf8');
}

/**
 * Published sample specifications that the previous ruleset rejected (documentation-only rules were
 * errors). Real-world files must import under every policy that does not opt into spec enforcement.
 */
describe('real-world OpenAPI documents', () => {
	for (const name of fixtureNames) {
		for (const lintPolicy of ['off', 'warn'] as const satisfies readonly OpenApiLintPolicy[]) {
			it(`imports ${name} under the ${lintPolicy} policy`, async () => {
				const result = await createUseCase().execute({
					content: readFixture(name),
					sourceFormat: 'yaml',
					lintPolicy,
				});

				expect(result.document).toBeDefined();
			});
		}

		it(`reports style advice for ${name} as non-blocking info`, async () => {
			const result = await createUseCase().execute({
				content: readFixture(name),
				sourceFormat: 'yaml',
				lintPolicy: 'warn',
			});

			expect(result.warnings.every((issue) => issue.severity !== 'error')).toBe(true);
			expect(result.warnings.some((issue) => issue.category === 'style')).toBe(true);
		});

		it(`does not block ${name} in strict mode because it breaks no spec rule`, async () => {
			const result = await createUseCase().execute({
				content: readFixture(name),
				sourceFormat: 'yaml',
				lintPolicy: 'strict',
			});

			expect(result.document).toBeDefined();
		});
	}

	it('blocks a genuine spec violation only in strict mode', async () => {
		const content = [
			'openapi: 3.0.3',
			'info: { title: T, version: "1" }',
			'paths:',
			'  /users/{id}:',
			'    get:',
			'      responses: { "200": { description: ok } }',
		].join('\n');

		await expect(
			createUseCase().execute({ content, sourceFormat: 'yaml', lintPolicy: 'strict' }),
		).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });

		const lenient = await createUseCase().execute({
			content,
			sourceFormat: 'yaml',
			lintPolicy: 'warn',
		});
		expect(lenient.warnings.some((issue) => issue.code === 'path-params')).toBe(true);
	});

	it('handles circular schema references without crashing', async () => {
		const content = [
			'openapi: 3.0.3',
			'info: { title: T, version: "1" }',
			'paths: {}',
			'components:',
			'  schemas:',
			'    Node:',
			'      type: object',
			'      properties:',
			'        next: { $ref: "#/components/schemas/Node" }',
		].join('\n');

		const result = await createUseCase().execute({
			content,
			sourceFormat: 'yaml',
			lintPolicy: 'strict',
		});
		expect(result.document).toBeDefined();
	});
});
