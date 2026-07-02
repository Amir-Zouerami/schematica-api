import { Injectable } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';
import type {
	ApiInfoMetadataState,
	ApiMetadataState,
	ApiSecuritySchemeState,
	ApiServerState,
	ApiTagState,
} from './types/api-metadata-state.interface';
import type { ApiSecurityRequirementState } from './types/api-security-requirement-state.interface';
import type {
	ApiInfoWriteInput,
	ApiSecurityRequirementWriteInput,
	ApiSecuritySchemeWriteInput,
	ApiServerWriteInput,
	ApiTagWriteInput,
} from './types/api-metadata-write-input.interface';

const securitySchemeNamePattern = /^[a-zA-Z0-9._-]+$/u;
const pathItemReservedFields = new Set(['$ref', 'summary', 'description', 'servers', 'parameters']);
const operationMethodNames = new Set([
	'get',
	'put',
	'post',
	'delete',
	'options',
	'head',
	'patch',
	'trace',
]);

type MutableOpenApiJsonObject = Record<string, OpenApiJsonValue>;

interface OperationReference {
	readonly path: string;
	readonly method: string;
}

/**
 * Pure OpenAPI metadata editor. It intentionally operates on cloned JSON objects and preserves raw
 * fields/vendor extensions so simple metadata edits do not destroy advanced OpenAPI content.
 */
@Injectable()
export class OpenApiMetadataEditor {
	readMetadata(document: OpenApiJsonObject): ApiMetadataState {
		const info = readObject(document.info);
		const components = readObject(document.components);
		const securitySchemes = readObject(components.securitySchemes);

		return {
			info: this.readInfo(info),
			servers: readObjectArray(document.servers).map((server) => this.readServer(server)),
			tags: readObjectArray(document.tags)
				.map((tag) => this.readTag(tag))
				.filter((tag) => tag.name.length > 0),
			securitySchemes: Object.entries(securitySchemes).map(([name, scheme]) =>
				this.readSecurityScheme(name, readObject(scheme)),
			),
			globalSecurity: readObjectArray(document.security).map((requirement) =>
				cloneObject(requirement),
			),
			globalSecurityRequirements: this.readSecurityRequirements(document.security),
		};
	}

	updateInfo(document: OpenApiJsonObject, input: ApiInfoWriteInput): OpenApiJsonObject {
		const title = input.title.trim();
		const version = input.version.trim();
		if (title.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'OpenAPI info title is required.');
		if (version.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'OpenAPI info version is required.');

		const next = cloneObject(document);
		const rawInfo =
			input.rawInfo === undefined
				? cloneObject(readObject(next.info))
				: cloneObject(input.rawInfo);
		rawInfo.title = title;
		rawInfo.version = version;
		writeOptionalString(rawInfo, 'description', input.description);
		writeOptionalString(rawInfo, 'termsOfService', input.termsOfService);
		writeOptionalObject(rawInfo, 'contact', input.contact);
		writeOptionalObject(rawInfo, 'license', input.license);
		next.info = rawInfo;
		return next;
	}

	replaceServers(
		document: OpenApiJsonObject,
		servers: readonly ApiServerWriteInput[],
	): OpenApiJsonObject {
		const next = cloneObject(document);
		next.servers = servers.map((server) => this.buildServer(server));
		return next;
	}

	upsertServer(document: OpenApiJsonObject, input: ApiServerWriteInput): OpenApiJsonObject {
		const url = input.url.trim();
		const rawServer = this.buildServer({ ...input, url });
		const next = cloneObject(document);
		const existingServers = readObjectArray(next.servers).map((server) => cloneObject(server));
		const nextServers: MutableOpenApiJsonObject[] = [];
		let replaced = false;

		for (const server of existingServers) {
			if (readString(server.url) === url) {
				nextServers.push(rawServer);
				replaced = true;
			} else {
				nextServers.push(server);
			}
		}

		if (!replaced) nextServers.push(rawServer);
		next.servers = nextServers;
		return next;
	}

	deleteServer(document: OpenApiJsonObject, url: string): OpenApiJsonObject {
		const normalizedUrl = url.trim();
		if (normalizedUrl.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'Server URL is required.');

		const next = cloneObject(document);
		const existingServers = readObjectArray(next.servers).map((server) => cloneObject(server));
		let removed = false;
		const nextServers = existingServers.filter((server) => {
			const matches = readString(server.url) === normalizedUrl;
			if (matches) removed = true;
			return !matches;
		});

		if (!removed) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'OpenAPI server was not found.', {
				details: { url: normalizedUrl },
			});
		}

		if (nextServers.length === 0) delete next.servers;
		else next.servers = nextServers;
		return next;
	}

	replaceTags(document: OpenApiJsonObject, tags: readonly ApiTagWriteInput[]): OpenApiJsonObject {
		const seen = new Set<string>();
		const next = cloneObject(document);
		next.tags = tags.map((tag) => {
			const built = this.buildTag(tag);
			if (seen.has(built.name as string)) {
				throw new ApplicationError('VALIDATION_FAILED', 'Duplicate OpenAPI tag name.', {
					details: { name: built.name },
				});
			}
			seen.add(built.name as string);
			return built;
		});
		return next;
	}

	upsertTag(document: OpenApiJsonObject, input: ApiTagWriteInput): OpenApiJsonObject {
		const rawTag = this.buildTag(input);
		const name = rawTag.name as string;
		const next = cloneObject(document);
		const existingTags = readObjectArray(next.tags).map((tag) => cloneObject(tag));
		const nextTags: MutableOpenApiJsonObject[] = [];
		let replaced = false;

		for (const tag of existingTags) {
			if (readString(tag.name) === name) {
				nextTags.push(rawTag);
				replaced = true;
			} else {
				nextTags.push(tag);
			}
		}

		if (!replaced) nextTags.push(rawTag);
		next.tags = nextTags;
		return next;
	}

	deleteTag(
		document: OpenApiJsonObject,
		name: string,
		deleteReferences: boolean,
	): OpenApiJsonObject {
		const tagName = name.trim();
		if (tagName.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'Tag name is required.');

		const next = cloneObject(document);
		const tags = readObjectArray(next.tags).map((tag) => cloneObject(tag));
		if (!tags.some((tag) => readString(tag.name) === tagName)) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'OpenAPI tag was not found.', {
				details: { name: tagName },
			});
		}

		const references = this.findTagReferences(next, tagName);
		if (references.length > 0 && !deleteReferences) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'OpenAPI tag is still referenced by operations.',
				{
					details: { name: tagName, references },
				},
			);
		}

		const remainingTags = tags.filter((tag) => readString(tag.name) !== tagName);
		if (remainingTags.length === 0) delete next.tags;
		else next.tags = remainingTags;

		return deleteReferences ? this.removeTagReferences(next, tagName) : next;
	}

	upsertSecurityScheme(
		document: OpenApiJsonObject,
		input: ApiSecuritySchemeWriteInput,
	): OpenApiJsonObject {
		this.assertSecuritySchemeName(input.name);
		const rawScheme = cloneObject(input.rawScheme);
		if (input.type !== undefined) writeOptionalString(rawScheme, 'type', input.type);
		if (input.description !== undefined)
			writeOptionalString(rawScheme, 'description', input.description);
		if (typeof rawScheme.type !== 'string' || rawScheme.type.trim().length === 0) {
			throw new ApplicationError('VALIDATION_FAILED', 'Security scheme type is required.');
		}

		const next = cloneObject(document);
		const components = cloneObject(readObject(next.components));
		const securitySchemes = cloneObject(readObject(components.securitySchemes));
		securitySchemes[input.name] = rawScheme;
		components.securitySchemes = securitySchemes;
		next.components = components;
		return next;
	}

	deleteSecurityScheme(
		document: OpenApiJsonObject,
		name: string,
		deleteReferences = false,
	): OpenApiJsonObject {
		this.assertSecuritySchemeName(name);
		const next = cloneObject(document);
		const components = cloneObject(readObject(next.components));
		const securitySchemes = cloneObject(readObject(components.securitySchemes));
		if (securitySchemes[name] === undefined) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Security scheme was not found.', {
				details: { name },
			});
		}

		const references = this.findSecuritySchemeReferences(next, name);
		if (references.length > 0 && !deleteReferences) {
			throw new ApplicationError(
				'RESOURCE_CONFLICT',
				'Security scheme is still referenced by security requirements.',
				{
					details: { name, references },
				},
			);
		}

		delete securitySchemes[name];
		components.securitySchemes = securitySchemes;
		next.components = components;
		return deleteReferences ? this.removeSecuritySchemeReferences(next, name) : next;
	}

	replaceGlobalSecurity(
		document: OpenApiJsonObject,
		requirements: readonly OpenApiJsonObject[],
	): OpenApiJsonObject {
		const next = cloneObject(document);
		next.security = requirements.map((requirement) => cloneObject(requirement));
		return next;
	}

	upsertGlobalSecurityRequirement(
		document: OpenApiJsonObject,
		input: ApiSecurityRequirementWriteInput,
	): OpenApiJsonObject {
		this.assertValidSecurityRequirement(input.rawRequirement);
		const next = cloneObject(document);
		const requirements = readObjectArray(next.security).map((requirement) =>
			cloneObject(requirement),
		);
		const rawRequirement = cloneObject(input.rawRequirement);

		if (input.index === undefined || input.index === null) {
			requirements.push(rawRequirement);
		} else {
			this.assertSecurityRequirementIndex(input.index, requirements.length, true);
			requirements[input.index] = rawRequirement;
		}

		next.security = requirements;
		return next;
	}

	deleteGlobalSecurityRequirement(document: OpenApiJsonObject, index: number): OpenApiJsonObject {
		const next = cloneObject(document);
		const requirements = readObjectArray(next.security).map((requirement) =>
			cloneObject(requirement),
		);
		this.assertSecurityRequirementIndex(index, requirements.length, false);
		requirements.splice(index, 1);
		if (requirements.length === 0) delete next.security;
		else next.security = requirements;
		return next;
	}

	getGlobalSecurityRequirement(
		document: OpenApiJsonObject,
		index: number,
	): ApiSecurityRequirementState | null {
		const requirements = this.readSecurityRequirements(document.security);
		return requirements.find((requirement) => requirement.index === index) ?? null;
	}

	private buildServer(server: ApiServerWriteInput): MutableOpenApiJsonObject {
		const url = server.url.trim();
		if (url.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'Server URL is required.');

		const rawServer = server.rawServer === undefined ? {} : cloneObject(server.rawServer);
		rawServer.url = url;
		writeOptionalString(rawServer, 'description', server.description);
		writeOptionalObject(rawServer, 'variables', server.variables);
		return rawServer;
	}

	private buildTag(tag: ApiTagWriteInput): MutableOpenApiJsonObject {
		const name = tag.name.trim();
		if (name.length === 0)
			throw new ApplicationError('VALIDATION_FAILED', 'Tag name is required.');

		const rawTag = tag.rawTag === undefined ? {} : cloneObject(tag.rawTag);
		rawTag.name = name;
		writeOptionalString(rawTag, 'description', tag.description);
		writeOptionalObject(rawTag, 'externalDocs', tag.externalDocs);
		return rawTag;
	}

	private findTagReferences(
		document: OpenApiJsonObject,
		tagName: string,
	): readonly OperationReference[] {
		const references: OperationReference[] = [];
		forEachOperation(document, (path, method, operation) => {
			if (Array.isArray(operation.tags) && operation.tags.includes(tagName))
				references.push({ path, method });
		});
		return references;
	}

	private removeTagReferences(document: OpenApiJsonObject, tagName: string): OpenApiJsonObject {
		return mapOperations(document, (operation) => {
			if (!Array.isArray(operation.tags) || !operation.tags.includes(tagName))
				return operation;
			const nextOperation = cloneObject(operation);
			const remainingTags = operation.tags.filter(
				(tag): tag is string => typeof tag === 'string' && tag !== tagName,
			);
			if (remainingTags.length === 0) delete nextOperation.tags;
			else nextOperation.tags = remainingTags;
			return nextOperation;
		});
	}

	private findSecuritySchemeReferences(
		document: OpenApiJsonObject,
		name: string,
	): readonly OperationReference[] {
		const references: OperationReference[] = [];
		if (securityRequirementsReferenceScheme(document.security, name))
			references.push({ path: '<root>', method: '<root>' });
		forEachOperation(document, (path, method, operation) => {
			if (securityRequirementsReferenceScheme(operation.security, name))
				references.push({ path, method });
		});
		return references;
	}

	private removeSecuritySchemeReferences(
		document: OpenApiJsonObject,
		name: string,
	): OpenApiJsonObject {
		const next = cloneObject(document);
		writeCleanedSecurityRequirements(next, 'security', name);
		return mapOperations(next, (operation) => {
			if (!securityRequirementsReferenceScheme(operation.security, name)) return operation;
			const nextOperation = cloneObject(operation);
			writeCleanedSecurityRequirements(nextOperation, 'security', name);
			return nextOperation;
		});
	}

	private readInfo(info: OpenApiJsonObject): ApiInfoMetadataState {
		return {
			title: readString(info.title),
			version: readString(info.version),
			description: readNullableString(info.description),
			termsOfService: readNullableString(info.termsOfService),
			contact: readNullableObject(info.contact),
			license: readNullableObject(info.license),
			rawInfo: cloneObject(info),
		};
	}

	private readServer(server: OpenApiJsonObject): ApiServerState {
		return {
			url: readString(server.url),
			description: readNullableString(server.description),
			variables: readNullableObject(server.variables),
			rawServer: cloneObject(server),
		};
	}

	private readTag(tag: OpenApiJsonObject): ApiTagState {
		return {
			name: readString(tag.name),
			description: readNullableString(tag.description),
			externalDocs: readNullableObject(tag.externalDocs),
			rawTag: cloneObject(tag),
		};
	}

	private readSecurityScheme(name: string, scheme: OpenApiJsonObject): ApiSecuritySchemeState {
		return {
			name,
			type: readNullableString(scheme.type),
			description: readNullableString(scheme.description),
			rawScheme: cloneObject(scheme),
		};
	}

	private readSecurityRequirements(
		value: OpenApiJsonValue | undefined,
	): ApiSecurityRequirementState[] {
		return readObjectArray(value).map((requirement, index) => ({
			index,
			schemeNames: Object.keys(requirement)
				.filter((key) => !key.startsWith('x-'))
				.sort((left, right) => left.localeCompare(right)),
			rawRequirement: cloneObject(requirement),
		}));
	}

	private assertSecurityRequirementIndex(
		index: number,
		requirementCount: number,
		allowReplaceAtEnd: boolean,
	): void {
		const maximumIndex = allowReplaceAtEnd ? requirementCount : requirementCount - 1;
		if (!Number.isInteger(index) || index < 0 || index > maximumIndex) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Security requirement was not found.',
				{
					details: { index, requirementCount },
				},
			);
		}
	}

	private assertValidSecurityRequirement(requirement: OpenApiJsonObject): void {
		for (const [schemeName, scopes] of Object.entries(requirement)) {
			if (schemeName.startsWith('x-')) continue;
			this.assertSecuritySchemeName(schemeName);
			if (!Array.isArray(scopes) || !scopes.every((scope) => typeof scope === 'string')) {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Security requirement scopes must be an array of strings.',
					{ details: { schemeName } },
				);
			}
		}
	}

	private assertSecuritySchemeName(name: string): void {
		if (!securitySchemeNamePattern.test(name)) {
			throw new ApplicationError('VALIDATION_FAILED', 'Security scheme name is invalid.', {
				details: { name },
			});
		}
	}
}

function forEachOperation(
	document: OpenApiJsonObject,
	visitor: (path: string, method: string, operation: OpenApiJsonObject) => void,
): void {
	const paths = readObject(document.paths);
	for (const [path, pathItemValue] of Object.entries(paths)) {
		const pathItem = readObject(pathItemValue);
		for (const [method, operationValue] of Object.entries(pathItem)) {
			if (pathItemReservedFields.has(method)) continue;
			if (!operationMethodNames.has(method) || !isOpenApiJsonObject(operationValue)) continue;
			visitor(path, method, operationValue);
		}
	}
}

function mapOperations(
	document: OpenApiJsonObject,
	mapper: (operation: OpenApiJsonObject) => OpenApiJsonObject,
): OpenApiJsonObject {
	const next = cloneObject(document);
	const paths = cloneObject(readObject(next.paths));
	for (const [path, pathItemValue] of Object.entries(paths)) {
		const pathItem = cloneObject(readObject(pathItemValue));
		let changed = false;
		for (const [method, operationValue] of Object.entries(pathItem)) {
			if (pathItemReservedFields.has(method)) continue;
			if (!operationMethodNames.has(method) || !isOpenApiJsonObject(operationValue)) continue;
			const mapped = mapper(operationValue);
			if (mapped !== operationValue) {
				pathItem[method] = mapped;
				changed = true;
			}
		}
		if (changed) paths[path] = pathItem;
	}
	next.paths = paths;
	return next;
}

function securityRequirementsReferenceScheme(
	value: OpenApiJsonValue | undefined,
	name: string,
): boolean {
	if (!Array.isArray(value)) return false;
	return value.some(
		(requirement) => isOpenApiJsonObject(requirement) && Object.hasOwn(requirement, name),
	);
}

function writeCleanedSecurityRequirements(
	target: MutableOpenApiJsonObject,
	key: string,
	name: string,
): void {
	const value = target[key];
	if (!Array.isArray(value)) return;

	const cleanedRequirements = value
		.filter(isOpenApiJsonObject)
		.map((requirement) => {
			const nextRequirement = cloneObject(requirement);
			delete nextRequirement[name];
			return nextRequirement;
		})
		.filter((requirement) => Object.keys(requirement).length > 0);

	if (cleanedRequirements.length === 0) delete target[key];
	else target[key] = cleanedRequirements;
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	return isOpenApiJsonObject(value) ? value : {};
}

function readObjectArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonObject[] {
	return Array.isArray(value) ? value.filter(isOpenApiJsonObject) : [];
}

function readNullableObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject | null {
	return isOpenApiJsonObject(value) ? cloneObject(value) : null;
}

function isOpenApiJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: OpenApiJsonValue | undefined): string {
	return typeof value === 'string' ? value : '';
}

function readNullableString(value: OpenApiJsonValue | undefined): string | null {
	return typeof value === 'string' ? value : null;
}

function writeOptionalString(
	target: Record<string, OpenApiJsonValue>,
	key: string,
	value: string | null | undefined,
): void {
	if (value === undefined) return;
	const trimmed = value === null ? null : value.trim();
	if (trimmed === null || trimmed.length === 0) delete target[key];
	else target[key] = trimmed;
}

function writeOptionalObject(
	target: Record<string, OpenApiJsonValue>,
	key: string,
	value: OpenApiJsonObject | null | undefined,
): void {
	if (value === undefined) return;
	if (value === null) delete target[key];
	else target[key] = cloneObject(value);
}

function cloneObject(value: OpenApiJsonObject): MutableOpenApiJsonObject {
	return JSON.parse(JSON.stringify(value)) as MutableOpenApiJsonObject;
}
