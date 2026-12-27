import { describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';

const env: Pick<EnvService, 'validationPolicy'> = { validationPolicy: 'warn' };
const parse = new ParseOpenApiDocumentUseCase(
	new JsonOpenApiParserService(),
	new YamlOpenApiParserService(),
	new BasicOpenApiNormalizerService(),
	new BasicOpenApiStructuralValidatorService(),
	new SpectralOpenApiLinterService(),
	new EnvOpenApiLintPolicyEvaluatorService(env as EnvService),
);

const refusal = async (content: string, lintPolicy?: 'strict') => {
	try {
		await parse.execute({
			sourceFormat: 'json',
			content,
			...(lintPolicy === undefined ? {} : { lintPolicy }),
		});
	} catch (error) {
		return (error as Error).message;
	}
	return 'accepted';
};

describe('why a document was refused', () => {
	it('names the first structural problem, where it is, and how many more there are', async () => {
		expect(await refusal(JSON.stringify({ openapi: '3.0.3' }))).toBe(
			'The document is not a usable OpenAPI specification: The info.title field is required (at $.info.title). 1 other problem follows.',
		);
	});

	it('says which setting to change when strict validation refused it', async () => {
		const message = await refusal(
			JSON.stringify({
				openapi: '3.0.3',
				info: { title: 'x', version: '1' },
				paths: { '/a': { get: {} } },
			}),
			'strict',
		);

		expect(message).toContain('refused by the strict validation setting');
		expect(message).toContain('(at $.paths."/a".get)');
		expect(message).toContain('Warn');
	});

	it('accepts the same document when validation only warns', async () => {
		expect(
			await refusal(
				JSON.stringify({
					openapi: '3.0.3',
					info: { title: 'x', version: '1' },
					paths: { '/a': { get: {} } },
				}),
			),
		).toBe('accepted');
	});

	it('says which OpenAPI version it was given and which it reads', async () => {
		const message = await refusal(JSON.stringify({ openapi: '4.0.0' }));

		expect(message).toContain(
			'This document is OpenAPI 4.0.0, but Schematica reads only OpenAPI 3.0.x, 3.1.x and 3.2.x',
		);
	});

	it('says a Swagger 2 document needs converting', async () => {
		const message = await refusal(JSON.stringify({ swagger: '2.0' }));

		expect(message).toContain('This is a Swagger 2.0 document');
		expect(message).toContain('convert it first');
	});
});
