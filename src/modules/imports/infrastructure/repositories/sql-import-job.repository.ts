import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { ImportWarning } from '@/modules/imports/domain/types/import-warning.interface';
import type { ImportedEnvironment } from '@/modules/imports/domain/types/imported-environment.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { importJobStatuses } from '@/modules/imports/domain/types/import-job-status.type';
import { importSourceFormats } from '@/modules/imports/domain/types/import-source-format.type';
import { supportedOpenApiVersions } from '@/modules/openapi-core/domain/types/openapi-version.type';
import {
	readOptionalRow,
	readRows,
	toIsoText,
	toJsonText,
	toNullableIsoText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

const warningsSchema: z.ZodType<readonly ImportWarning[]> = z.array(
	z.object({
		severity: z.enum(['warning', 'info']),
		category: z.enum(['structure', 'spec', 'style']),
		code: z.string(),
		message: z.string(),
		path: z.string(),
	}),
);

const environmentsSchema: z.ZodType<readonly ImportedEnvironment[]> = z.array(
	z.object({
		name: z.string(),
		variables: z.array(
			z.object({
				key: z.string(),
				value: z.string(),
				enabled: z.boolean(),
				secret: z.boolean(),
				description: z.string().nullable(),
			}),
		),
	}),
);

/**
 * Import jobs keep the normalized OpenAPI snapshot taken at preview time, so applying a job later is
 * deterministic even after a restart or after the project's document has changed.
 */
@Injectable()
export class SqlImportJobRepository implements ImportJobRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(importJob: ImportJob): Promise<void> {
		const state = importJob.toState();
		await upsertRow(
			this.database,
			{ table: 'import_jobs', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				source_format: state.sourceFormat,
				status: state.status,
				title: state.document.title,
				version: state.document.version,
				openapi_version: state.document.openapiVersion,
				path_count: state.document.pathCount,
				operation_count: state.document.operationCount,
				schema_count: state.document.schemaCount,
				document: toJsonText(state.document.document),
				warnings: toJsonText(state.warnings),
				environments: toJsonText(state.environments),
				created_at: toIsoText(state.createdAt),
				applied_at: toNullableIsoText(state.appliedAt),
			},
		);
	}

	async findById(importJobId: EntityId): Promise<ImportJob | null> {
		const rows = await this.database.all('SELECT * FROM import_jobs WHERE id = ?', [
			importJobId,
		]);
		return readOptionalRow(rows, toImportJob);
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ImportJob[]> {
		const rows = await this.database.all(
			'SELECT * FROM import_jobs WHERE project_id = ? ORDER BY created_at DESC, id',
			[projectId],
		);
		return readRows(rows, toImportJob);
	}
}

function toImportJob(row: RowReader): ImportJob {
	const document: OpenApiDocumentState = {
		title: row.text('title'),
		version: row.text('version'),
		openapiVersion: row.oneOf('openapi_version', supportedOpenApiVersions),
		pathCount: row.integer('path_count'),
		operationCount: row.integer('operation_count'),
		schemaCount: row.integer('schema_count'),
		document: row.jsonObject('document'),
	};

	return ImportJob.rehydrate({
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		sourceFormat: row.oneOf('source_format', importSourceFormats),
		status: row.oneOf('status', importJobStatuses),
		document,
		warnings: row.json('warnings', warningsSchema),
		environments: row.json('environments', environmentsSchema),
		createdAt: row.date('created_at'),
		appliedAt: row.nullableDate('applied_at'),
	});
}
