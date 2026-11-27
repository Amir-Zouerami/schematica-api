import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';

import type { ApiDocumentRevisionDetailResponseDto } from '../dto/api-document-revision-detail-response.dto';
import type { ApiDocumentRevisionListResponseDto } from '../dto/api-document-revision-list-response.dto';
import type { ApiDocumentRevisionResponseDto } from '../dto/api-document-revision-response.dto';
import type { RestoreApiDocumentRevisionResponseDto } from '../dto/restore-api-document-revision-response.dto';

import { toApiDocumentSummaryResponseDto } from './api-document-response.mapper';

/** Maps revision history state into stable HTTP DTOs. */
export function toApiDocumentRevisionListResponseDto(
	revisions: readonly ApiDocumentRevisionSummaryState[],
): ApiDocumentRevisionListResponseDto {
	return { revisions: revisions.map(toApiDocumentRevisionResponseDto) };
}

/** Maps one full revision snapshot into a response DTO. */
export function toApiDocumentRevisionDetailResponseDto(
	revision: ApiDocumentRevisionState,
): ApiDocumentRevisionDetailResponseDto {
	return {
		...toApiDocumentRevisionResponseDto(toRevisionSummary(revision)),
		document: revision.document.document,
	};
}

/** Maps a revision restore result into the response shape expected by editors. */
export function toRestoreApiDocumentRevisionResponseDto(
	document: CurrentApiDocumentState,
	restoredFromRevision: number,
): RestoreApiDocumentRevisionResponseDto {
	return {
		document: toApiDocumentSummaryResponseDto(document),
		restoredFromRevision,
	};
}

function toApiDocumentRevisionResponseDto(
	revision: ApiDocumentRevisionSummaryState,
): ApiDocumentRevisionResponseDto {
	return {
		projectId: revision.projectId,
		sourceImportJobId: revision.sourceImportJobId,
		revision: revision.revision,
		title: revision.title,
		version: revision.version,
		openapiVersion: revision.openapiVersion,
		pathCount: revision.pathCount,
		operationCount: revision.operationCount,
		schemaCount: revision.schemaCount,
		createdAt: revision.createdAt.toISOString(),
	};
}

function toRevisionSummary(revision: ApiDocumentRevisionState): ApiDocumentRevisionSummaryState {
	return {
		projectId: revision.projectId,
		sourceImportJobId: revision.sourceImportJobId,
		revision: revision.revision,
		title: revision.document.title,
		version: revision.document.version,
		openapiVersion: revision.document.openapiVersion,
		pathCount: revision.document.pathCount,
		operationCount: revision.document.operationCount,
		schemaCount: revision.document.schemaCount,
		createdAt: revision.createdAt,
	};
}
