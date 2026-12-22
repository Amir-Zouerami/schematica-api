import { Inject, Injectable } from '@nestjs/common';

import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { NamespaceRepository } from '@/modules/namespaces/application/types/namespace-repository.interface';
import type { NamespaceState } from '@/modules/namespaces/domain/types/namespace-state.interface';
import type { SqlDatabase, SqlRow } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';
import { namespaceNameTaken } from '@/modules/namespaces/application/errors/namespace-errors';
import { Namespace } from '@/modules/namespaces/domain/namespace.entity';
import { readCount, RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { isUniqueViolation } from '@/platform/database/sql/unique-violation';
import { upsertRow } from '@/platform/database/sql/upsert';
import { nameKey } from '@/shared/domain/name-key';

const nameConstraint = { sqlite: 'namespaces.name_key', postgres: 'namespaces_name_key_key' };

@Injectable()
export class SqlNamespaceRepository implements NamespaceRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	list(): Promise<readonly Namespace[]> {
		return this.load('1 = 1', []);
	}

	async findById(namespaceId: EntityId): Promise<Namespace | null> {
		const [namespace] = await this.load('n.id = ?', [namespaceId]);
		return namespace ?? null;
	}

	async findByName(name: string): Promise<Namespace | null> {
		const [namespace] = await this.load('n.name_key = ?', [nameKey(name)]);
		return namespace ?? null;
	}

	async save(namespace: Namespace): Promise<void> {
		const state = namespace.toState();
		try {
			await this.persist(state);
		} catch (error) {
			// Two administrators choosing the same name at once get past the check made before saving.
			if (isUniqueViolation(error, nameConstraint)) throw namespaceNameTaken(state.name);
			throw error;
		}
	}

	private async persist(state: NamespaceState): Promise<void> {
		await this.database.transaction(async () => {
			await upsertRow(
				this.database,
				{ table: 'namespaces', key: ['id'] },
				{
					id: state.id,
					name: state.name,
					name_key: nameKey(state.name),
					description: state.description,
					open_creation: state.openCreation ? 1 : 0,
					created_at: state.createdAt.toISOString(),
					updated_at: state.updatedAt.toISOString(),
				},
			);
			await this.database.run('DELETE FROM namespace_memberships WHERE namespace_id = ?', [
				state.id,
			]);
			await this.database.run('DELETE FROM namespace_team_grants WHERE namespace_id = ?', [
				state.id,
			]);
			for (const { userId, role } of state.members) {
				await this.database.run(
					'INSERT INTO namespace_memberships (namespace_id, user_id, role) VALUES (?, ?, ?)',
					[state.id, userId, role],
				);
			}
			for (const { teamId, role } of state.teams) {
				await this.database.run(
					'INSERT INTO namespace_team_grants (namespace_id, team_id, role) VALUES (?, ?, ?)',
					[state.id, teamId, role],
				);
			}
		});
	}

	async delete(namespaceId: EntityId): Promise<boolean> {
		return (await this.database.run('DELETE FROM namespaces WHERE id = ?', [namespaceId])) > 0;
	}

	async countProjects(namespaceId: EntityId): Promise<number> {
		return readCount(
			await this.database.all(
				'SELECT COUNT(*) AS total FROM projects WHERE namespace_id = ?',
				[namespaceId],
			),
		);
	}

	async listRolesOf(userId: EntityId): Promise<ReadonlyMap<EntityId, readonly ProjectRole[]>> {
		const rows = await this.database.all(
			`SELECT namespace_id, role FROM namespace_memberships WHERE user_id = ?
			 UNION ALL
			 SELECT g.namespace_id, g.role FROM namespace_team_grants g
			 JOIN team_members m ON m.team_id = g.team_id WHERE m.user_id = ?`,
			[userId, userId],
		);
		const roles = new Map<EntityId, ProjectRole[]>();
		for (const row of rows) {
			const reader = new RowReader(row);
			const namespaceId = reader.entityId('namespace_id');
			roles.set(namespaceId, [
				...(roles.get(namespaceId) ?? []),
				reader.oneOf('role', projectRoles),
			]);
		}
		return roles;
	}

	private async load(
		condition: string,
		params: readonly string[],
	): Promise<readonly Namespace[]> {
		const [namespaces, members, teams] = await Promise.all([
			this.database.all(
				`SELECT n.* FROM namespaces n WHERE ${condition} ORDER BY n.name_key, n.id`,
				params,
			),
			this.database.all(
				`SELECT m.* FROM namespace_memberships m JOIN namespaces n ON n.id = m.namespace_id
				 WHERE ${condition} ORDER BY m.namespace_id, m.user_id`,
				params,
			),
			this.database.all(
				`SELECT g.* FROM namespace_team_grants g JOIN namespaces n ON n.id = g.namespace_id
				 WHERE ${condition} ORDER BY g.namespace_id, g.team_id`,
				params,
			),
		]);
		const membersOf = groupBy(members, (reader) => ({
			userId: reader.entityId('user_id'),
			role: reader.oneOf('role', projectRoles),
		}));
		const teamsOf = groupBy(teams, (reader) => ({
			teamId: reader.entityId('team_id'),
			role: reader.oneOf('role', projectRoles),
		}));
		return namespaces.map((row) => {
			const reader = new RowReader(row);
			const id = reader.entityId('id');
			return Namespace.rehydrate({
				id,
				name: reader.text('name'),
				description: reader.nullableText('description'),
				openCreation: reader.boolean('open_creation'),
				members: membersOf.get(id) ?? [],
				teams: teamsOf.get(id) ?? [],
				createdAt: reader.date('created_at'),
				updatedAt: reader.date('updated_at'),
			});
		});
	}
}

function groupBy<TItem>(
	rows: readonly SqlRow[],
	read: (reader: RowReader) => TItem,
): Map<string, TItem[]> {
	const grouped = new Map<string, TItem[]>();
	for (const row of rows) {
		const reader = new RowReader(row);
		const key = reader.text('namespace_id');
		grouped.set(key, [...(grouped.get(key) ?? []), read(reader)]);
	}
	return grouped;
}
