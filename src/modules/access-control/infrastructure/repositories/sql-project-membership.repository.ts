import { Inject, Injectable } from '@nestjs/common';

import type { ProjectMembershipRepository } from '@/modules/access-control/application/types/project-membership-repository.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';
import { readOptionalRow, readRows } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

/** Authorization checks sit on common request paths, so every lookup is index-backed. */
@Injectable()
export class SqlProjectMembershipRepository implements ProjectMembershipRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async save(membership: ProjectMembership): Promise<void> {
		const state = membership.toState();
		await upsertRow(
			this.database,
			{ table: 'project_memberships', key: ['project_id', 'user_id'] },
			{
				project_id: state.projectId,
				user_id: state.userId,
				role: state.role,
				created_at: state.createdAt.toISOString(),
				updated_at: state.updatedAt.toISOString(),
			},
		);
	}

	async findByProjectAndUser(
		projectId: EntityId,
		userId: EntityId,
	): Promise<ProjectMembership | null> {
		const rows = await this.database.all(
			'SELECT * FROM project_memberships WHERE project_id = ? AND user_id = ?',
			[projectId, userId],
		);
		return readOptionalRow(rows, toMembership);
	}

	async listByProjectId(projectId: EntityId): Promise<readonly ProjectMembership[]> {
		const rows = await this.database.all(
			'SELECT * FROM project_memberships WHERE project_id = ? ORDER BY created_at, user_id',
			[projectId],
		);
		return readRows(rows, toMembership);
	}

	async listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			'SELECT project_id FROM project_memberships WHERE user_id = ?',
			[userId],
		);
		return readRows(rows, (row) => row.entityId('project_id'));
	}

	async deleteByProjectAndUser(projectId: EntityId, userId: EntityId): Promise<void> {
		await this.database.run(
			'DELETE FROM project_memberships WHERE project_id = ? AND user_id = ?',
			[projectId, userId],
		);
	}

	async deleteByProjectId(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM project_memberships WHERE project_id = ?', [
			projectId,
		]);
	}
}

function toMembership(row: RowReader): ProjectMembership {
	return ProjectMembership.rehydrate({
		projectId: row.entityId('project_id'),
		userId: row.entityId('user_id'),
		role: row.oneOf('role', projectRoles),
		createdAt: new Date(row.text('created_at')),
		updatedAt: new Date(row.text('updated_at')),
	});
}
