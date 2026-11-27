import { describe, expect, it } from 'vitest';

import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';

import { OpenApiJsonExporter } from '@/modules/exports/infrastructure/exporters/openapi-json.exporter';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import {
	createOpenApiDocumentFixture,
	createOpenApiDocumentWithResponseExamplesFixture,
	readFixtureObject,
} from '../fixtures/openapi-document.fixture';

const baseOptions: ExportOptionsState = {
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

/** OpenAPI exporter tests guard the major rewrite rule that examples are data, not disposable UI. */
describe('OpenApiJsonExporter', () => {
	it('preserves multiple response examples by default', () => {
		const exporter = new OpenApiJsonExporter();
		const artifact = exporter.exportDocument(
			createCurrentApiDocumentFixture({
				document: createOpenApiDocumentWithResponseExamplesFixture(),
				revision: 9,
			}),
			baseOptions,
		);
		const exported = readFixtureObject(JSON.parse(artifact.content));
		const examples = readResponseExamples(exported);

		expect(Object.keys(examples).sort()).toEqual(['success-user']);
		expect(artifact.metadata.sourceDocumentRevision).toBe(9);
		expect(artifact.metadata.sourceDocumentEtag).toBe('W/\"api-document-revision-9\"');
	});

	it('exports selected operations and can suppress component schemas', () => {
		const exporter = new OpenApiJsonExporter();
		const artifact = exporter.exportDocument(
			createCurrentApiDocumentFixture({ document: createOpenApiDocumentFixture() }),
			{
				...baseOptions,
				includeSchemas: false,
				selectedOperations: [{ path: '/users/{id}', method: 'get' }],
			},
		);
		const exported = readFixtureObject(JSON.parse(artifact.content));
		const paths = readFixtureObject(exported.paths);
		const selectedPath = readFixtureObject(paths['/users/{id}']);
		const components = exported.components;

		expect(Object.keys(paths)).toEqual(['/users/{id}']);
		expect(selectedPath.get).toBeDefined();
		expect(paths['/users']).toBeUndefined();
		expect(components).toBeUndefined();
		expect(artifact.metadata.operationCount).toBe(1);
	});

	it('strips response examples only when explicitly disabled', () => {
		const exporter = new OpenApiJsonExporter();
		const artifact = exporter.exportDocument(
			createCurrentApiDocumentFixture({
				document: createOpenApiDocumentWithResponseExamplesFixture(),
			}),
			{
				...baseOptions,
				includeResponseExamples: false,
			},
		);
		const exported = readFixtureObject(JSON.parse(artifact.content));
		const mediaType = readResponseMediaType(exported);

		expect(mediaType.examples).toBeUndefined();
		expect(mediaType.example).toBeUndefined();
	});
});

function readResponseExamples(
	document: ReturnType<typeof createOpenApiDocumentWithResponseExamplesFixture>,
) {
	return readFixtureObject(readResponseMediaType(document).examples);
}

function readResponseMediaType(
	document: ReturnType<typeof createOpenApiDocumentWithResponseExamplesFixture>,
) {
	const paths = readFixtureObject(document.paths);
	const path = readFixtureObject(paths['/users/{id}']);
	const operation = readFixtureObject(path.get);
	const responses = readFixtureObject(operation.responses);
	const response = readFixtureObject(responses['200']);
	const content = readFixtureObject(response.content);
	return readFixtureObject(content['application/json']);
}
