import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import { CurrentApiDocument } from '@/modules/api-documents/domain/current-api-document.entity';
import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';

const documentsCollection = parseJsonStoreCollectionKey('api-documents');
const revisionsCollection = parseJsonStoreCollectionKey('api-document-revisions');

interface StoredCurrentApiDocumentRecord {
	readonly projectId: EntityId;
	readonly sourceImportJobId: EntityId;
	readonly document: OpenApiDocumentState;
	readonly revision: number;
	readonly importedAt: string;
	readonly updatedAt: string;
}

interface StoredApiDocumentRevisionRecord {
	readonly projectId: EntityId;
	readonly sourceImportJobId: EntityId;
	readonly revision: number;
	readonly document: OpenApiDocumentState;
	readonly createdAt: string;
}

/**
 * Restart-safe active API document repository. It persists the current document and append-only
 * revision snapshots as JSON until the SQL repository is introduced behind the same port.
 */
@Injectable()
export class JsonFileApiDocumentRepository implements ApiDocumentRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async saveCurrentDocument(document: CurrentApiDocumentState): Promise<void> {
		const currentDocument = CurrentApiDocument.create(document);
		const currentState = cloneCurrentDocumentState(currentDocument.toState());
		const record = toStoredCurrentApiDocumentRecord(currentState);

		await this.store.mutateCollection<StoredCurrentApiDocumentRecord>(
			documentsCollection,
			(records) => [
				...records.filter((candidate) => candidate.projectId !== record.projectId),
				record,
			],
		);

		await this.appendRevisionIfMissing(currentState);
	}

	async findCurrentByProjectId(projectId: EntityId): Promise<CurrentApiDocumentState | null> {
		const records =
			await this.store.readCollection<StoredCurrentApiDocumentRecord>(documentsCollection);
		const record = records.find((candidate) => candidate.projectId === projectId);
		return record === undefined
			? null
			: cloneCurrentDocumentState(toCurrentApiDocumentState(record));
	}

	async listRevisionsByProjectId(
		projectId: EntityId,
	): Promise<readonly ApiDocumentRevisionSummaryState[]> {
		const records =
			await this.store.readCollection<StoredApiDocumentRevisionRecord>(revisionsCollection);
		return records
			.filter((revision) => revision.projectId === projectId)
			.map(toApiDocumentRevisionState)
			.map(toRevisionSummary)
			.sort((left, right) => right.revision - left.revision);
	}

	async findRevisionByProjectId(
		projectId: EntityId,
		revision: number,
	): Promise<ApiDocumentRevisionState | null> {
		const records =
			await this.store.readCollection<StoredApiDocumentRevisionRecord>(revisionsCollection);
		const record = records.find(
			(candidate) => candidate.projectId === projectId && candidate.revision === revision,
		);
		return record === undefined ? null : cloneRevisionState(toApiDocumentRevisionState(record));
	}

	private async appendRevisionIfMissing(document: CurrentApiDocumentState): Promise<void> {
		const record = toStoredApiDocumentRevisionRecord({
			projectId: document.projectId,
			sourceImportJobId: document.sourceImportJobId,
			revision: document.revision,
			document: cloneOpenApiDocumentState(document.document),
			createdAt: new Date(document.updatedAt),
		});

		await this.store.mutateCollection<StoredApiDocumentRevisionRecord>(
			revisionsCollection,
			(records) => {
				if (
					records.some(
						(candidate) =>
							candidate.projectId === record.projectId &&
							candidate.revision === record.revision,
					)
				) {
					return records;
				}
				return [...records, record];
			},
		);
	}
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
		createdAt: new Date(revision.createdAt),
	};
}

function toStoredCurrentApiDocumentRecord(
	state: CurrentApiDocumentState,
): StoredCurrentApiDocumentRecord {
	return {
		projectId: state.projectId,
		sourceImportJobId: state.sourceImportJobId,
		document: cloneOpenApiDocumentState(state.document),
		revision: state.revision,
		importedAt: state.importedAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}

function toCurrentApiDocumentState(
	record: StoredCurrentApiDocumentRecord,
): CurrentApiDocumentState {
	return {
		projectId: record.projectId,
		sourceImportJobId: record.sourceImportJobId,
		document: cloneOpenApiDocumentState(record.document),
		revision: record.revision,
		importedAt: new Date(record.importedAt),
		updatedAt: new Date(record.updatedAt),
	};
}

function toStoredApiDocumentRevisionRecord(
	state: ApiDocumentRevisionState,
): StoredApiDocumentRevisionRecord {
	return {
		projectId: state.projectId,
		sourceImportJobId: state.sourceImportJobId,
		revision: state.revision,
		document: cloneOpenApiDocumentState(state.document),
		createdAt: state.createdAt.toISOString(),
	};
}

function toApiDocumentRevisionState(
	record: StoredApiDocumentRevisionRecord,
): ApiDocumentRevisionState {
	return {
		projectId: record.projectId,
		sourceImportJobId: record.sourceImportJobId,
		revision: record.revision,
		document: cloneOpenApiDocumentState(record.document),
		createdAt: new Date(record.createdAt),
	};
}

function cloneRevisionState(revision: ApiDocumentRevisionState): ApiDocumentRevisionState {
	return {
		projectId: revision.projectId,
		sourceImportJobId: revision.sourceImportJobId,
		revision: revision.revision,
		document: cloneOpenApiDocumentState(revision.document),
		createdAt: new Date(revision.createdAt),
	};
}

function cloneCurrentDocumentState(document: CurrentApiDocumentState): CurrentApiDocumentState {
	return {
		projectId: document.projectId,
		sourceImportJobId: document.sourceImportJobId,
		document: cloneOpenApiDocumentState(document.document),
		revision: document.revision,
		importedAt: new Date(document.importedAt),
		updatedAt: new Date(document.updatedAt),
	};
}

function cloneOpenApiDocumentState(document: OpenApiDocumentState): OpenApiDocumentState {
	return {
		title: document.title,
		version: document.version,
		openapiVersion: document.openapiVersion,
		pathCount: document.pathCount,
		operationCount: document.operationCount,
		schemaCount: document.schemaCount,
		document: cloneJsonObject(document.document),
	};
}

function cloneJsonObject(value: OpenApiJsonObject): OpenApiJsonObject {
	return JSON.parse(JSON.stringify(value)) as OpenApiJsonObject;
}
