import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { Exporter } from '@/modules/exports/application/types/exporter.interface';
import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ExportOptionsState } from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportedArtifactState } from '@/modules/exports/domain/types/exported-artifact-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';
import { ExportedArtifact } from '@/modules/exports/domain/exported-artifact.entity';

import type {
	InsomniaAuthenticationState,
	InsomniaBodyParameterState,
	InsomniaBodyState,
	InsomniaExportState,
	InsomniaHeaderState,
	InsomniaRequestGroupState,
	InsomniaRequestState,
	InsomniaResourceState,
} from './types/insomnia-export-state.interface';
import type { OpenApiOperationEntry } from './types/openapi-operation-entry.interface';

import {
	buildOperationName,
	buildRequestUrl,
	readCollectionParameters,
	readOperationAuth,
	readPrimaryRequestBody,
	readResponseExamples,
	readTags,
	stringifyBody,
} from './support/collection-export.helpers';
import { readOpenApiOperations } from './support/openapi-operation-reader';

const workspaceId = 'wrk_schematica_export';
const environmentId = 'env_schematica_export';

/**
 * Insomnia exporter for the portable v4 JSON format. Insomnia does not provide a broadly portable
 * first-class response-example resource, so examples are preserved in request descriptions when the
 * user opts into exporting examples.
 */
@Injectable()
export class InsomniaCollectionExporter implements Exporter {
	readonly format: ExportFormat = 'insomnia-collection';

	exportDocument(
		document: CurrentApiDocumentState,
		options: ExportOptionsState,
	): ExportedArtifactState {
		const operations = readOpenApiOperations(
			document.document.document,
			options.selectedOperations,
		);
		const resources: InsomniaResourceState[] = [
			{
				_id: workspaceId,
				_type: 'workspace',
				name: document.document.title,
				scope: 'collection',
			},
			...(options.includeEnvironment
				? [
						{
							_id: environmentId,
							_type: 'environment' as const,
							parentId: workspaceId,
							name: options.environmentName ?? 'Base Environment',
							data: buildInsomniaEnvironmentData(
								document.document.document,
								operations,
								options,
							),
						},
					]
				: []),
		];
		const groupIds = new Map<string, string>();

		for (const operation of operations) {
			const parentId =
				options.grouping === 'tag'
					? ensureGroup(
							resources,
							groupIds,
							readTags(operation.operation)[0] ?? 'Untagged',
						)
					: workspaceId;

			resources.push(
				buildRequestResource(document.document.document, operation, parentId, options),
			);
		}

		const exportPayload: InsomniaExportState = {
			_type: 'export',
			__export_format: 4,
			__export_date: new Date(0).toISOString(),
			__export_source: 'Schematica',
			resources,
		};
		const artifact = ExportedArtifact.create({
			format: this.format,
			fileName: `${slugify(document.document.title)}.insomnia.json`,
			contentType: 'application/json',
			content: JSON.stringify(exportPayload, null, '\t'),
			warnings: options.includeResponseExamples
				? [
						{
							code: 'INSOMNIA_RESPONSE_EXAMPLES_IN_DESCRIPTION',
							message:
								'Insomnia export stores response examples in request descriptions.',
						},
					]
				: [],
			metadata: {
				title: document.document.title,
				version: document.document.version,
				operationCount: operations.length,
				generatedAt: new Date(0).toISOString(),
				sourceDocumentRevision: document.revision,
				sourceDocumentEtag: formatApiDocumentEtag(document.revision),
			},
		});

		return artifact.toState();
	}
}

function buildInsomniaEnvironmentData(
	document: CurrentApiDocumentState['document']['document'],
	operations: readonly OpenApiOperationEntry[],
	options: ExportOptionsState,
): Readonly<Record<string, string>> {
	const data = new Map<string, string>();
	data.set('baseUrl', options.baseUrl);

	for (const variable of options.environmentVariables) {
		if (!variable.enabled) continue;
		data.set(
			variable.key,
			variable.secret && !options.includeSecretEnvironmentValues ? '' : variable.value,
		);
	}

	for (const operation of operations) {
		const auth = readOperationAuth(document, operation);
		if (auth !== null) data.set(auth.variableName, '');
		if (auth?.type === 'basic') {
			data.set(`${auth.variableName}Username`, '');
			data.set(`${auth.variableName}Password`, '');
		}
	}

	return Object.fromEntries(data.entries());
}

function ensureGroup(
	resources: InsomniaResourceState[],
	groupIds: Map<string, string>,
	name: string,
): string {
	const existing = groupIds.get(name);
	if (existing !== undefined) return existing;

	const id = `fld_${stableId(name)}`;
	const group: InsomniaRequestGroupState = {
		_id: id,
		_type: 'request_group',
		parentId: workspaceId,
		name,
	};
	resources.push(group);
	groupIds.set(name, id);
	return id;
}

function buildRequestResource(
	document: CurrentApiDocumentState['document']['document'],
	entry: OpenApiOperationEntry,
	parentId: string,
	options: ExportOptionsState,
): InsomniaRequestState {
	const body = readPrimaryRequestBody(entry.operation);
	const auth = readOperationAuth(document, entry);
	const parameters = readCollectionParameters(entry);
	const baseUrl = options.includeEnvironment ? '{{ _.baseUrl }}' : options.baseUrl;
	const queryParameters = parameters
		.filter((parameter) => parameter.location === 'query')
		.map((parameter) => ({
			name: parameter.name,
			value: parameter.value,
			...(parameter.description === undefined ? {} : { description: parameter.description }),
		}));
	const cookieHeader = buildCookieHeader(parameters);
	const headers = parameters
		.filter((parameter) => parameter.location === 'header')
		.map((parameter) => ({
			name: parameter.name,
			value: parameter.value,
			...(parameter.description === undefined ? {} : { description: parameter.description }),
		}));

	return {
		_id: `req_${stableId(`${entry.method}:${entry.path}`)}`,
		_type: 'request',
		parentId,
		name: buildOperationName(entry.method, entry.path, entry.operation),
		method: entry.method,
		url: buildRequestUrl(baseUrl, entry.path),
		headers: cookieHeader === null ? headers : [...headers, cookieHeader],
		...(queryParameters.length === 0 ? {} : { parameters: queryParameters }),
		...(auth === null ? {} : { authentication: buildInsomniaAuth(auth) }),
		body: body === null ? {} : buildInsomniaBody(body),
		description: options.includeResponseExamples ? buildExamplesDescription(entry) : '',
	};
}

function buildCookieHeader(
	parameters: readonly ReturnType<typeof readCollectionParameters>[number][],
): InsomniaHeaderState | null {
	const cookieParameters = parameters.filter((parameter) => parameter.location === 'cookie');
	if (cookieParameters.length === 0) return null;

	return {
		name: 'Cookie',
		value: cookieParameters
			.map((parameter) => `${parameter.name}=${parameter.value}`)
			.join('; '),
	};
}

function buildInsomniaAuth(
	auth: NonNullable<ReturnType<typeof readOperationAuth>>,
): InsomniaAuthenticationState {
	if (auth.type === 'bearer') {
		return { type: 'bearer', token: `{{ _.${auth.variableName} }}` };
	}

	if (auth.type === 'basic') {
		return {
			type: 'basic',
			username: `{{ _.${auth.variableName}Username }}`,
			password: `{{ _.${auth.variableName}Password }}`,
		};
	}

	return {
		type: 'apikey',
		key: auth.parameterName ?? 'api_key',
		value: `{{ _.${auth.variableName} }}`,
		addTo: auth.location === 'query' ? 'queryParams' : 'header',
	};
}

function buildInsomniaBody(
	body: NonNullable<ReturnType<typeof readPrimaryRequestBody>>,
): InsomniaBodyState {
	if (body.mode === 'raw') {
		return { mimeType: body.mimeType, text: body.raw ?? '' };
	}

	return {
		mimeType: body.mimeType,
		params: (body.fields ?? []).map(
			(field): InsomniaBodyParameterState => ({
				name: field.key,
				type: field.kind,
				...(field.kind === 'file' ? { fileName: '' } : { value: field.value }),
				...(field.contentType === undefined ? {} : { contentType: field.contentType }),
			}),
		),
	};
}

function buildExamplesDescription(entry: OpenApiOperationEntry): string {
	const examples = readResponseExamples(entry.operation);
	if (examples.length === 0) return '';

	return examples
		.map((example) => {
			const title = `### ${example.statusCode} ${example.name} (${example.mediaType})`;
			return `${title}\n\n\`\`\`json\n${stringifyBody(example.body)}\n\`\`\``;
		})
		.join('\n\n');
}

function stableId(value: string): string {
	return createHash('sha1').update(value).digest('hex').slice(0, 16);
}

function slugify(value: string): string {
	const cleaned = value
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/gu, '-')
		.replace(/^-+|-+$/gu, '');

	return cleaned.length > 0 ? cleaned : 'schematica-api';
}
