import type { ReadApiMetadataResult } from '@/modules/api-metadata/application/types/read-api-metadata.result';
import type { UpdateApiMetadataResult } from '@/modules/api-metadata/application/types/update-api-metadata.result';
import type {
	ApiMetadataState,
	ApiSecuritySchemeState,
	ApiServerState,
	ApiTagState,
} from '@/modules/api-metadata/domain/types/api-metadata-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiMetadataResponseDto } from '../dto/api-metadata-response.dto';
import type { ApiSecuritySchemeMetadataDto } from '../dto/api-security-scheme-metadata.dto';
import type { ApiServerMetadataDto } from '../dto/api-server-metadata.dto';
import type { ApiTagMetadataDto } from '../dto/api-tag-metadata.dto';

import { toApiSecurityRequirementResponseDto } from './api-security-requirement-response.mapper';

/** Maps application metadata state to the HTTP DTO contract. */
export function toApiMetadataResponseDto(
	result: ReadApiMetadataResult | UpdateApiMetadataResult,
): ApiMetadataResponseDto {
	const metadata = toPlainMetadata(result.metadata);
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		...metadata,
	};
}

export function toApiServerMetadataDto(server: ApiServerState): ApiServerMetadataDto {
	return {
		url: server.url,
		description: server.description,
		variables: server.variables,
		rawServer: server.rawServer,
	};
}

export function toApiTagMetadataDto(tag: ApiTagState): ApiTagMetadataDto {
	return {
		name: tag.name,
		description: tag.description,
		externalDocs: tag.externalDocs,
		rawTag: tag.rawTag,
	};
}

export function toApiSecuritySchemeMetadataDto(
	scheme: ApiSecuritySchemeState,
): ApiSecuritySchemeMetadataDto {
	return {
		name: scheme.name,
		type: scheme.type,
		description: scheme.description,
		rawScheme: scheme.rawScheme,
	};
}

function toPlainMetadata(
	metadata: ApiMetadataState,
): Omit<ApiMetadataResponseDto, 'revision' | 'etag'> {
	return {
		info: metadata.info,
		servers: metadata.servers.map(toApiServerMetadataDto),
		tags: metadata.tags.map(toApiTagMetadataDto),
		securitySchemes: metadata.securitySchemes.map(toApiSecuritySchemeMetadataDto),
		globalSecurity: metadata.globalSecurity.map((requirement) => ({ ...requirement })),
		globalSecurityRequirements: metadata.globalSecurityRequirements.map(
			toApiSecurityRequirementResponseDto,
		),
	};
}
