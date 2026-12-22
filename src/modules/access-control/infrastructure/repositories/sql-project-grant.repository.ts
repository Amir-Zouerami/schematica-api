import { Inject, Injectable } from '@nestjs/common';

import type { ProjectGrantRepository } from '@/modules/access-control/application/types/project-grant-repository.interface';
import type { InheritedAccess } from '@/modules/access-control/domain/types/project-access-list.interface';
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

	async listNamespaceRoles(
		projectId: EntityId,
		userId: EntityId,
	): Promise<readonly ProjectRole[]> {
		const rows = await this.database.all(
			`SELECT m.role FROM projects p
			 JOIN namespace_memberships m ON m.namespace_id = p.namespace_id
			 WHERE p.id = ? AND m.user_id = ?
			 UNION ALL
			 SELECT g.role FROM projects p
			 JOIN namespace_team_grants g ON g.namespace_id = p.namespace_id
			 JOIN team_members t ON t.team_id = g.team_id
			 WHERE p.id = ? AND t.user_id = ?`,
			[projectId, userId, projectId, userId],
		);
		return rows.map((row) => new RowReader(row).oneOf('role', projectRoles));
	}

	async getInheritedAccess(projectId: EntityId): Promise<InheritedAccess> {
		const [namespaces, members, teams] = await Promise.all([
			this.database.all(
				`SELECT n.id, n.name FROM projects p JOIN namespaces n ON n.id = p.namespace_id
				 WHERE p.id = ?`,
				[projectId],
			),
			this.database.all(
				`SELECT m.user_id, m.role FROM projects p
				 JOIN namespace_memberships m ON m.namespace_id = p.namespace_id
				 WHERE p.id = ? ORDER BY m.user_id`,
				[projectId],
			),
			this.database.all(
				`SELECT g.team_id, g.role FROM projects p
				 JOIN namespace_team_grants g ON g.namespace_id = p.namespace_id
				 WHERE p.id = ? ORDER BY g.team_id`,
				[projectId],
			),
		]);
		const [namespace] = namespaces.map((row) => new RowReader(row));
		if (namespace === undefined) {
			throw new Error('A project belongs to a namespace.');
		}
		return {
			namespaceId: namespace.entityId('id'),
			namespaceName: namespace.text('name'),
			members: members.map((row) => {
				const reader = new RowReader(row);
				return {
					userId: reader.entityId('user_id'),
					role: reader.oneOf('role', projectRoles),
				};
			}),
			teams: teams.map((row) => {
				const reader = new RowReader(row);
				return {
					teamId: reader.entityId('team_id'),
					role: reader.oneOf('role', projectRoles),
				};
			}),
		};
	}

	async listProjectIdsGrantedTo(userId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			`SELECT g.project_id AS project_id FROM project_team_grants g
			 JOIN team_members m ON m.team_id = g.team_id WHERE m.user_id = ?
			 UNION
			 SELECT p.id AS project_id FROM projects p
			 WHERE p.namespace_id IN (
				SELECT namespace_id FROM namespace_memberships WHERE user_id = ?
				UNION
				SELECT g.namespace_id FROM namespace_team_grants g
				JOIN team_members m ON m.team_id = g.team_id WHERE m.user_id = ?
			 )`,
			[userId, userId, userId],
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

	async listNamespaceUserIds(projectId: EntityId): Promise<readonly EntityId[]> {
		const rows = await this.database.all(
			`SELECT m.user_id FROM projects p
			 JOIN namespace_memberships m ON m.namespace_id = p.namespace_id WHERE p.id = ?
			 UNION
			 SELECT t.user_id FROM projects p
			 JOIN namespace_team_grants g ON g.namespace_id = p.namespace_id
			 JOIN team_members t ON t.team_id = g.team_id WHERE p.id = ?`,
			[projectId, projectId],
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
