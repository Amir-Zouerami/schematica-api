import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import type { ExportJobSummary } from '@/modules/exports/application/types/export-job-summary.interface';
import type { ExportWarning } from '@/modules/exports/domain/types/export-warning.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { exportFormats } from '@/modules/exports/domain/types/export-format.type';
import { exportJobStatuses } from '@/modules/exports/domain/types/export-job-state.interface';
import {
	readOptionalRow,
	readRows,
	toIsoText,
	toJsonText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

/** `path` is optional on a warning; the transform keeps the key absent rather than `undefined`. */
const warningsSchema: z.ZodType<readonly ExportWarning[]> = z.array(
	z
		.object({ code: z.string(), message: z.string(), path: z.string().optional() })
		.transform(
			({ code, message, path }): ExportWarning =>
				path === undefined ? { code, message } : { code, message, path },
		),
);

/** Every column except the artifact content. */
const summaryColumns =
	'id, project_id, actor_user_id, status, format, file_name, content_type, warnings, operation_count, generated_at, source_document_revision, source_document_etag, created_at';

/**
 * Export history keeps the generated artifact content so users can download exactly what was
 * produced, even after exporter defaults or the project's document change.
 */
@Injectable()
export class SqlExportJobRepository implements ExportJobRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(exportJob: ExportJob): Promise<void> {
		const state = exportJob.toState();
		const { artifact } = state;
		await upsertRow(
			this.database,
			{ table: 'export_jobs', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				actor_user_id: state.actorUserId,
				status: state.status,
				format: artifact.format,
				file_name: artifact.fileName,
				content_type: artifact.contentType,
				content: artifact.content,
				warnings: toJsonText(artifact.warnings),
				title: artifact.metadata.title,
				version: artifact.metadata.version,
				operation_count: artifact.metadata.operationCount,
				generated_at: artifact.metadata.generatedAt,
				source_document_revision: artifact.metadata.sourceDocumentRevision,
				source_document_etag: artifact.metadata.sourceDocumentEtag,
				contains_environment: artifact.metadata.containsEnvironment === true ? 1 : 0,
				created_at: toIsoText(state.createdAt),
			},
		);
	}

	async findById(exportJobId: EntityId): Promise<ExportJob | null> {
		const rows = await this.database.all('SELECT * FROM export_jobs WHERE id = ?', [
			exportJobId,
		]);
		return readOptionalRow(rows, toExportJob);
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ExportJob[]> {
		const rows = await this.database.all(
			'SELECT * FROM export_jobs WHERE project_id = ? ORDER BY created_at DESC, id',
			[projectId],
		);
		return readRows(rows, toExportJob);
	}

	async listSummariesByProjectId(projectId: EntityId): Promise<readonly ExportJobSummary[]> {
		const rows = await this.database.all(
			`SELECT ${summaryColumns} FROM export_jobs WHERE project_id = ? ORDER BY created_at DESC, id`,
			[projectId],
		);
		return readRows(rows, toExportJobSummary);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM export_jobs WHERE project_id = ?', [projectId]);
	}
}

function toExportJobSummary(row: RowReader): ExportJobSummary {
	return {
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		actorUserId: row.entityId('actor_user_id'),
		status: row.oneOf('status', exportJobStatuses),
		format: row.oneOf('format', exportFormats),
		fileName: row.text('file_name'),
		contentType: row.text('content_type'),
		warningCount: row.json('warnings', warningsSchema).length,
		operationCount: row.integer('operation_count'),
		generatedAt: row.text('generated_at'),
		sourceDocumentRevision: row.integer('source_document_revision'),
		sourceDocumentEtag: row.text('source_document_etag'),
		createdAt: row.date('created_at').toISOString(),
	};
}

function toExportJob(row: RowReader): ExportJob {
	return ExportJob.rehydrate({
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		actorUserId: row.entityId('actor_user_id'),
		status: row.oneOf('status', exportJobStatuses),
		artifact: {
			format: row.oneOf('format', exportFormats),
			fileName: row.text('file_name'),
			contentType: row.text('content_type'),
			content: row.text('content'),
			warnings: row.json('warnings', warningsSchema),
			metadata: {
				title: row.text('title'),
				version: row.text('version'),
				operationCount: row.integer('operation_count'),
				generatedAt: row.text('generated_at'),
				sourceDocumentRevision: row.integer('source_document_revision'),
				sourceDocumentEtag: row.text('source_document_etag'),
				...(row.boolean('contains_environment') ? { containsEnvironment: true } : {}),
			},
		},
		createdAt: row.date('created_at'),
	});
}
