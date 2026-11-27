import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';

import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type {
	OpenApiLintPolicyEvaluationInput,
	OpenApiLintPolicyEvaluator,
	OpenApiLintPolicyResult,
} from '@/modules/openapi-core/application/types/openapi-lint-policy-evaluator.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiJsonExporter } from '@/modules/exports/infrastructure/exporters/openapi-json.exporter';
import { OpenApiYamlExporter } from '@/modules/exports/infrastructure/exporters/openapi-yaml.exporter';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import {
	createOpenApi31RoundTripFixture,
	readFixtureArray,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

const exportOptions: ExportOptionsState = {
	includeResponseExamples: true,
	includeSchemas: true,
	includeEnvironment: false,
	includeSecretEnvironmentValues: false,
	grouping: 'none',
	baseUrl: 'https://api.example.com',
	environmentName: null,
	environmentVariables: [],
	selectedOperations: [],
};

/** Round-trip fixture tests guard against losing high-value OpenAPI data before frontend work starts. */
describe('OpenAPI round-trip fixture coverage', () => {
	it('imports a dense OpenAPI 3.1 JSON fixture without losing Unicode, webhooks, callbacks, or examples', async () => {
		const parser = createParserUseCase();
		const source = createOpenApi31RoundTripFixture();
		const result = await parser.execute({
			sourceFormat: 'json',
			content: JSON.stringify(source),
		});
		const document = result.document.document;
		const info = readFixtureObject(document.info);
		const pathItem = readProfilePathItem(document);
		const operation = readFixtureObject(pathItem.post);
		const components = readFixtureObject(document.components);

		expect(result.document.title).toBe('Schematica فارسی API');
		expect(info.description).toContain('برای تست');
		expect(document['x-schematica-root-note']).toBe('ریشه سند باید حفظ شود');
		expect(readFixtureObject(document.webhooks)['profile.updated']).toBeDefined();
		expect(readFixtureObject(operation.callbacks).onProfileUpdated).toBeDefined();
		expect(operation['x-schematica-operation-note']).toBe('حفظ vendor extension');
		expect(Object.keys(readFixtureObject(readFixtureObject(components).pathItems))).toEqual([
			'ProfilePath',
		]);
		expect(readResponseExampleNames(operation, '400')).toEqual([
			'invalidName',
			'missingAvatar',
		]);
	});

	it('exports OpenAPI JSON and YAML with equivalent high-value data preservation', () => {
		const document = createCurrentApiDocumentFixture({
			document: createOpenApi31RoundTripFixture(),
			revision: 17,
		});
		const jsonArtifact = new OpenApiJsonExporter().exportDocument(document, exportOptions);
		const yamlArtifact = new OpenApiYamlExporter().exportDocument(document, exportOptions);
		const exportedJson = readFixtureObject(JSON.parse(jsonArtifact.content));
		const exportedYaml = readParsedYamlObject(yamlArtifact.content);

		expect(jsonArtifact.metadata.operationCount).toBe(1);
		expect(jsonArtifact.metadata.sourceDocumentEtag).toBe('W/"api-document-revision-17"');
		expect(yamlArtifact.metadata.sourceDocumentRevision).toBe(17);
		expect(readFixtureObject(exportedJson.webhooks)['profile.updated']).toBeDefined();
		expect(readFixtureObject(exportedYaml.webhooks)['profile.updated']).toBeDefined();
		expect(readFixtureObject(exportedYaml.info).description).toContain('برای تست');
		expect(readResponseExampleNames(readProfileOperation(exportedJson), '200')).toEqual([
			'minimal',
			'updated',
		]);
		expect(readResponseExampleNames(readProfileOperation(exportedYaml), '400')).toEqual([
			'invalidName',
			'missingAvatar',
		]);
	});

	it('keeps selected operation exports deterministic while preserving shared path-item metadata', () => {
		const document = createCurrentApiDocumentFixture({
			document: createOpenApi31RoundTripFixture(),
			revision: 18,
		});
		const artifact = new OpenApiJsonExporter().exportDocument(document, {
			...exportOptions,
			selectedOperations: [{ path: '/users/{userId}/profile', method: 'post' }],
		});
		const exported = readFixtureObject(JSON.parse(artifact.content));
		const paths = readFixtureObject(exported.paths);
		const pathItem = readFixtureObject(paths['/users/{userId}/profile']);

		expect(Object.keys(paths)).toEqual(['/users/{userId}/profile']);
		expect(pathItem.summary).toBe('Shared profile path summary');
		expect(pathItem.description).toBe('توضیح مسیر مشترک');
		expect(readFixtureArray(pathItem.parameters)).toHaveLength(1);
		expect(readFixtureArray(pathItem.servers)).toHaveLength(1);
		expect(pathItem.post).toBeDefined();
		expect(artifact.metadata.operationCount).toBe(1);
	});
});

function createParserUseCase(): ParseOpenApiDocumentUseCase {
	const lintPolicy: OpenApiLintPolicyEvaluator = {
		evaluate(input: OpenApiLintPolicyEvaluationInput): OpenApiLintPolicyResult {
			return { warnings: input.issues, blockingIssues: [] };
		},
	};

	return new ParseOpenApiDocumentUseCase(
		new JsonOpenApiParserService(),
		new YamlOpenApiParserService(),
		new BasicOpenApiNormalizerService(),
		new BasicOpenApiStructuralValidatorService(),
		new SpectralOpenApiLinterService(),
		lintPolicy,
	);
}

function readProfilePathItem(document: ReturnType<typeof createOpenApi31RoundTripFixture>) {
	return readFixtureObject(readFixtureObject(document.paths)['/users/{userId}/profile']);
}

function readProfileOperation(document: ReturnType<typeof createOpenApi31RoundTripFixture>) {
	return readFixtureObject(readProfilePathItem(document).post);
}

function readResponseExampleNames(
	operation: ReturnType<typeof readProfileOperation>,
	status: string,
) {
	const responses = readFixtureObject(operation.responses);
	const response = readFixtureObject(responses[status]);
	const content = readFixtureObject(response.content);
	const mediaType = readFixtureObject(content['application/json']);
	return Object.keys(readFixtureObject(mediaType.examples)).sort((left, right) =>
		left.localeCompare(right),
	);
}

function readParsedYamlObject(content: string): OpenApiJsonObject {
	const value = parseYaml(content) as unknown;
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new Error('Expected YAML export to parse as a JSON object.');
	}

	return value as OpenApiJsonObject;
}
