import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { ProjectLink } from '@/modules/projects/domain/types/project-link.interface';
import type { SqlRow } from '@/platform/database/sql/sql-database.port';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { PaginatedResult, PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { openApiLintPolicies } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import { Project } from '@/modules/projects/domain/project.entity';
import { placeholders, queryPage } from '@/platform/database/sql/pagination';
import { RowReader } from '@/platform/database/sql/row-reader';
import { readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

const newestFirst = 'created_at DESC, id';

@Injectable()
export class SqlProjectRepository implements ProjectRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(project: Project): Promise<void> {
		const state = project.toState();
		await this.database.transaction(async () => {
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
			await this.database.run('DELETE FROM project_links WHERE project_id = ?', [state.id]);
			for (const [position, link] of state.links.entries()) {
				await this.database.run(
					'INSERT INTO project_links (project_id, position, name, url) VALUES (?, ?, ?, ?)',
					[state.id, position, link.name, link.url],
				);
			}
		});
	}

	async findById(projectId: EntityId): Promise<Project | null> {
		const rows = await this.database.all('SELECT * FROM projects WHERE id = ?', [projectId]);
		const [project] = await this.withLinks(rows);
		return project ?? null;
	}

	async list(input: PaginationInput): Promise<PaginatedResult<Project>> {
		const { rows, meta } = await queryPage(this.database, {
			select: '*',
			from: 'projects',
			orderBy: newestFirst,
			page: input,
		});
		return { items: await this.withLinks(rows), meta };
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
		return { items: await this.withLinks(rows), meta };
	}

	/** Reads the links of all the rows with one more query. */
	private async withLinks(rows: readonly SqlRow[]): Promise<readonly Project[]> {
		if (rows.length === 0) return [];
		const ids = rows.map((row) => new RowReader(row).entityId('id'));
		const linkRows = await this.database.all(
			`SELECT * FROM project_links WHERE project_id IN (${placeholders(ids.length)}) ORDER BY project_id, position`,
			ids,
		);
		const links = new Map<string, ProjectLink[]>();
		for (const row of linkRows) {
			const reader = new RowReader(row);
			const projectId = reader.text('project_id');
			links.set(projectId, [
				...(links.get(projectId) ?? []),
				{ name: reader.text('name'), url: reader.text('url') },
			]);
		}
		return readRows(rows, (row) => toProject(row, links.get(row.text('id')) ?? []));
	}

	async delete(projectId: EntityId): Promise<boolean> {
		return (await this.database.run('DELETE FROM projects WHERE id = ?', [projectId])) > 0;
	}
}

function toProject(row: RowReader, links: readonly ProjectLink[]): Project {
	return Project.rehydrate({
		id: row.entityId('id'),
		name: row.text('name'),
		description: row.nullableText('description'),
		validation: { lintPolicy: row.oneOf('lint_policy', openApiLintPolicies) },
		links,
		createdAt: new Date(row.text('created_at')),
		updatedAt: new Date(row.text('updated_at')),
	});
}
