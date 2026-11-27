import { Inject, Injectable } from '@nestjs/common';

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type {
	ApiDocumentRevisionState,
	ApiDocumentRevisionSummaryState,
} from '@/modules/api-documents/domain/types/api-document-revision-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CurrentApiDocument } from '@/modules/api-documents/domain/current-api-document.entity';
import { supportedOpenApiVersions } from '@/modules/openapi-core/domain/types/openapi-version.type';
import {
	readOptionalRow,
	readRows,
	toIsoText,
	toJsonText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { insertRowIfAbsent, upsertRow } from '@/platform/database/sql/upsert';

/** Everything except the (potentially large) OpenAPI document body, for list views. */
const revisionSummaryColumns =
	'project_id, revision, source_import_job_id, title, version, openapi_version, path_count, operation_count, schema_count, created_at';

/**
 * Holds one current document per project plus append-only revision snapshots. The document body is
 * stored as JSON text; its summary fields are real columns so timelines and listings never read it.
 */
@Injectable()
export class SqlApiDocumentRepository implements ApiDocumentRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async saveCurrentDocument(document: CurrentApiDocumentState): Promise<void> {
		const current = CurrentApiDocument.create(document).toState();
		const body = toJsonText(current.document.document);

		await this.database.transaction(async () => {
			await upsertRow(
				this.database,
				{ table: 'api_documents', key: ['project_id'] },
				{
					project_id: current.projectId,
					source_import_job_id: current.sourceImportJobId,
					revision: current.revision,
					...documentSummaryColumns(current.document),
					document: body,
					imported_at: toIsoText(current.importedAt),
					updated_at: toIsoText(current.updatedAt),
				},
			);
			await insertRowIfAbsent(
				this.database,
				{ table: 'api_document_revisions', key: ['project_id', 'revision'] },
				{
					project_id: current.projectId,
					revision: current.revision,
					source_import_job_id: current.sourceImportJobId,
					...documentSummaryColumns(current.document),
					document: body,
					created_at: toIsoText(current.updatedAt),
				},
			);
		});
	}

	async findCurrentByProjectId(projectId: EntityId): Promise<CurrentApiDocumentState | null> {
		const rows = await this.database.all('SELECT * FROM api_documents WHERE project_id = ?', [
			projectId,
		]);
		return readOptionalRow(rows, toCurrentDocumentState);
	}

	async listRevisionsByProjectId(
		projectId: EntityId,
	): Promise<readonly ApiDocumentRevisionSummaryState[]> {
		const rows = await this.database.all(
			`SELECT ${revisionSummaryColumns} FROM api_document_revisions WHERE project_id = ? ORDER BY revision DESC`,
			[projectId],
		);
		return readRows(rows, toRevisionSummary);
	}

	async findRevisionByProjectId(
		projectId: EntityId,
		revision: number,
	): Promise<ApiDocumentRevisionState | null> {
		const rows = await this.database.all(
			'SELECT * FROM api_document_revisions WHERE project_id = ? AND revision = ?',
			[projectId, revision],
		);
		return readOptionalRow(rows, toRevisionState);
	}
}

function documentSummaryColumns(document: OpenApiDocumentState): {
	readonly title: string;
	readonly version: string;
	readonly openapi_version: string;
	readonly path_count: number;
	readonly operation_count: number;
	readonly schema_count: number;
} {
	return {
		title: document.title,
		version: document.version,
		openapi_version: document.openapiVersion,
		path_count: document.pathCount,
		operation_count: document.operationCount,
		schema_count: document.schemaCount,
	};
}

function toDocumentState(row: RowReader): OpenApiDocumentState {
	return {
		title: row.text('title'),
		version: row.text('version'),
		openapiVersion: row.oneOf('openapi_version', supportedOpenApiVersions),
		pathCount: row.integer('path_count'),
		operationCount: row.integer('operation_count'),
		schemaCount: row.integer('schema_count'),
		document: row.jsonObject('document'),
	};
}

function toCurrentDocumentState(row: RowReader): CurrentApiDocumentState {
	return {
		projectId: row.entityId('project_id'),
		sourceImportJobId: row.entityId('source_import_job_id'),
		document: toDocumentState(row),
		revision: row.integer('revision'),
		importedAt: new Date(row.text('imported_at')),
		updatedAt: new Date(row.text('updated_at')),
	};
}

function toRevisionState(row: RowReader): ApiDocumentRevisionState {
	return {
		projectId: row.entityId('project_id'),
		sourceImportJobId: row.entityId('source_import_job_id'),
		revision: row.integer('revision'),
		document: toDocumentState(row),
		createdAt: new Date(row.text('created_at')),
	};
}

function toRevisionSummary(row: RowReader): ApiDocumentRevisionSummaryState {
	return {
		projectId: row.entityId('project_id'),
		sourceImportJobId: row.entityId('source_import_job_id'),
		revision: row.integer('revision'),
		title: row.text('title'),
		version: row.text('version'),
		openapiVersion: row.oneOf('openapi_version', supportedOpenApiVersions),
		pathCount: row.integer('path_count'),
		operationCount: row.integer('operation_count'),
		schemaCount: row.integer('schema_count'),
		createdAt: new Date(row.text('created_at')),
	};
}
