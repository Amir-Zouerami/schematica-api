import { describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { forLinting } from '@/modules/openapi-core/infrastructure/linting/lintable-document';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';

const linter = new SpectralOpenApiLinterService();
const parse = (policy: 'warn' | 'strict') =>
	new ParseOpenApiDocumentUseCase(
		new JsonOpenApiParserService(),
		new YamlOpenApiParserService(),
		new BasicOpenApiNormalizerService(),
		new BasicOpenApiStructuralValidatorService(),
		linter,
		new EnvOpenApiLintPolicyEvaluatorService({ validationPolicy: policy } as EnvService),
	);

/** A 3.2 document that uses what 3.2 added, and is otherwise tidy. */
const document32 = () => ({
	openapi: '3.2.0',
	$self: 'https://api.example.com/openapi.json',
	info: { title: 'Search', version: '1.0.0', description: 'Searching.', contact: { name: 'Us' } },
	servers: [{ url: 'https://api.example.com', name: 'Live' }],
	tags: [
		{ name: 'Search', description: 'Find things.', kind: 'nav' },
		{ name: 'Deep', description: 'Deeper.', parent: 'Search' },
	],
	paths: {
		'/search': {
			query: {
				operationId: 'searchThings',
				summary: 'Search',
				description: 'Search with a body.',
				tags: ['Search'],
				requestBody: {
					content: {
						'application/json': {
							schema: { type: 'object', properties: { text: { type: 'string' } } },
							examples: { one: { dataValue: { text: 'cat' }, summary: 'A search' } },
						},
					},
				},
				responses: {
					'200': {
						description: 'Hits',
						content: { 'application/jsonl': { itemSchema: { type: 'object' } } },
					},
				},
			},
			additionalOperations: { COPY: { responses: { '200': { description: 'Copied' } } } },
		},
	},
});

describe('OpenAPI 3.2 documents', () => {
	it('is read as 3.2, with its QUERY operations counted', async () => {
		const result = await parse('warn').execute({
			sourceFormat: 'json',
			content: JSON.stringify(document32()),
		});

		expect(result.document.openapiVersion).toBe('3.2');
		expect(result.document.operationCount).toBe(1);
		expect(result.document.pathCount).toBe(1);
	});

	it('is not reported for what 3.2 added, even when the policy is strict', async () => {
		const findings = await linter.lint(document32() as never);

		expect(findings.filter((finding) => finding.code === 'oas3-schema')).toEqual([]);
		await expect(
			parse('strict').execute({
				sourceFormat: 'json',
				content: JSON.stringify(document32()),
			}),
		).resolves.toBeDefined();
	});

	it('is still told what is wrong with it', async () => {
		const broken = document32() as unknown as { paths: Record<string, unknown> };
		broken.paths['/search'] = { query: { responses: 'nope' } };

		const findings = await linter.lint(broken as never);

		// Found on the query operation, and spelled as the document spells it.
		expect(findings.some((finding) => finding.path.startsWith('$.paths."/search".query'))).toBe(
			true,
		);
		expect(findings.some((finding) => finding.path.includes('.post'))).toBe(false);
	});

	it('is checked as 3.1 on a copy, and the document itself is not touched', () => {
		const original = document32();
		const lintable = forLinting(original as never);
		const copy = lintable.document as unknown as Record<string, unknown>;

		expect(copy.openapi).toBe('3.1.0');
		expect(copy).not.toHaveProperty('$self');
		expect(original.openapi).toBe('3.2.0');
		expect(original.paths['/search']).toHaveProperty('query');
		expect(forLinting({ openapi: '3.1.0' } as never).document).toEqual({ openapi: '3.1.0' });
		expect(lintable.respell('$.paths."/search".post.responses')).toBe(
			'$.paths."/search".query.responses',
		);
	});

	it('keeps member names that people chose, such as a schema property called kind', () => {
		const document = {
			openapi: '3.2.0',
			components: {
				schemas: {
					Thing: {
						type: 'object',
						properties: { kind: { type: 'string' }, itemSchema: { type: 'string' } },
					},
				},
			},
		};

		const copy = forLinting(document as never).document as unknown as typeof document;

		expect(Object.keys(copy.components.schemas.Thing.properties)).toEqual([
			'kind',
			'itemSchema',
		]);
	});

	it('is what a 3.1 document becomes when it holds a QUERY operation', async () => {
		const labelled = { ...document32(), openapi: '3.1.0' };
		const result = await parse('warn').execute({
			sourceFormat: 'json',
			content: JSON.stringify(labelled),
		});

		expect(result.document.openapiVersion).toBe('3.2');
		expect(result.document.document.openapi).toBe('3.2.0');
	});

	it('leaves a 3.1 document without one at 3.1', async () => {
		const plain = {
			openapi: '3.1.0',
			info: { title: 'Plain', version: '1' },
			paths: { '/a': { get: { responses: { '200': { description: 'ok' } } } } },
		};
		const result = await parse('warn').execute({
			sourceFormat: 'json',
			content: JSON.stringify(plain),
		});

		expect(result.document.openapiVersion).toBe('3.1');
	});
});
