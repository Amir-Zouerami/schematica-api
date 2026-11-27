import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { openApiLintPolicies } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import { Project } from '@/modules/projects/domain/project.entity';
import { placeholders, queryPage } from '@/platform/database/sql/pagination';
import { readOptionalRow, readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

const newestFirst = 'created_at DESC, id';

@Injectable()
export class SqlProjectRepository implements ProjectRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(project: Project): Promise<void> {
		const state = project.toState();
		await upsertRow(
			this.database,
			{ table: 'projects', key: ['id'] },
			{
				id: state.id,
				name: state.name,
				description: state.description,
				lint_policy: state.validation.lintPolicy,
				created_at: state.createdAt.toISOString(),
				updated_at: state.updatedAt.toISOString(),
			},
		);
	}

	async findById(projectId: EntityId): Promise<Project | null> {
		const rows = await this.database.all('SELECT * FROM projects WHERE id = ?', [projectId]);
		return readOptionalRow(rows, toProject);
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'projects',
			orderBy: newestFirst,
			page: input,
		});
		return { items: readRows(rows, toProject), meta };
	}

	async listByIds(
		projectIds: readonly EntityId[],
		input: PaginationInput,
	): Promise<PaginatedResult<Project>> {
		if (projectIds.length === 0) {
			return {
				items: [],
				meta: { page: input.page, pageSize: input.pageSize, totalItems: 0, totalPages: 1 },
			};
		}

		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'projects',
			where: `id IN (${placeholders(projectIds.length)})`,
			params: projectIds,
			orderBy: newestFirst,
			page: input,
		});
		return { items: readRows(rows, toProject), meta };
	}

	async delete(projectId: EntityId): Promise<boolean> {
		return (await this.database.run('DELETE FROM projects WHERE id = ?', [projectId])) > 0;
	}
}

function toProject(row: RowReader): Project {
	return Project.rehydrate({
		id: row.entityId('id'),
		name: row.text('name'),
		description: row.nullableText('description'),
		validation: { lintPolicy: row.oneOf('lint_policy', openApiLintPolicies) },
		createdAt: new Date(row.text('created_at')),
		updatedAt: new Date(row.text('updated_at')),
	});
}
