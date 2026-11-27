import { Inject, Injectable } from '@nestjs/common';

import type { ProjectGrantRepository } from '@/modules/access-control/application/types/project-grant-repository.interface';
import type { ProjectGrants } from '@/modules/access-control/domain/types/project-grants.interface';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';
import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';

@Injectable()
export class SqlProjectGrantRepository implements ProjectGrantRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async get(projectId: EntityId): Promise<ProjectGrants> {
		const [teams, denials] = await Promise.all([
			this.database.all(
				'SELECT team_id, role FROM project_team_grants WHERE project_id = ? ORDER BY team_id',
				[projectId],
			),
			this.database.all(
				'SELECT user_id FROM project_denials WHERE project_id = ? ORDER BY user_id',
				[projectId],
			),
		]);
		return {
			teams: teams.map((row) => {
				const reader = new RowReader(row);
				return {
					teamId: reader.entityId('team_id'),
					role: reader.oneOf('role', projectRoles),
				};
			}),
			deniedUserIds: denials.map((row) => new RowReader(row).entityId('user_id')),
		};
	}

	async replace(projectId: EntityId, grants: ProjectGrants): Promise<void> {
		await this.database.transaction(async () => {
			await this.database.run('DELETE FROM project_team_grants WHERE project_id = ?', [
				projectId,
			]);
			await this.database.run('DELETE FROM project_denials WHERE project_id = ?', [
				projectId,
			]);
			for (const { teamId, role } of grants.teams) {
				await this.database.run(
					'INSERT INTO project_team_grants (project_id, team_id, role) VALUES (?, ?, ?)',
					[projectId, teamId, role],
				);
			}
			for (const userId of grants.deniedUserIds) {
				await this.database.run(
					'INSERT INTO project_denials (project_id, user_id) VALUES (?, ?)',
					[projectId, userId],
				);
			}
		});
	}

	async listTeamRoles(projectId: EntityId, userId: EntityId): Promise<readonly ProjectRole[]> {
		const rows = await this.database.all(
			`SELECT g.role FROM project_team_grants g
			 JOIN team_members m ON m.team_id = g.team_id
			 WHERE g.project_id = ? AND m.user_id = ?`,
			[projectId, userId],
		);
		return rows.map((row) => new RowReader(row).oneOf('role', projectRoles));
	}

	async listProjectIdsByTeamMember(userId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			`SELECT DISTINCT g.project_id FROM project_team_grants g
			 JOIN team_members m ON m.team_id = g.team_id
			 WHERE m.user_id = ?`,
			[userId],
		);
		return rows.map((row) => new RowReader(row).entityId('project_id'));
	}

	async listTeamMemberIds(projectId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			`SELECT DISTINCT m.user_id FROM project_team_grants g
			 JOIN team_members m ON m.team_id = g.team_id
			 WHERE g.project_id = ?`,
			[projectId],
		);
		return rows.map((row) => new RowReader(row).entityId('user_id'));
	}

	async isDenied(projectId: EntityId, userId: EntityId): Promise<boolean> {
		const rows = await this.database.all(
			'SELECT 1 AS found FROM project_denials WHERE project_id = ? AND user_id = ?',
			[projectId, userId],
		);
		return rows.length > 0;
	}

	async listDeniedProjectIds(userId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			'SELECT project_id FROM project_denials WHERE user_id = ?',
			[userId],
		);
		return rows.map((row) => new RowReader(row).entityId('project_id'));
	}
}
