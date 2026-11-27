import { Inject, Injectable } from '@nestjs/common';

import type { TeamRepository } from '@/modules/teams/application/types/team-repository.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { Team } from '@/modules/teams/domain/team.entity';
import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

@Injectable()
export class SqlTeamRepository implements TeamRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	list(): Promise<readonly Team[]> {
		return this.load('1 = 1', []);
	}

	async findById(teamId: EntityId): Promise<Team | null> {
		const [team] = await this.load('t.id = ?', [teamId]);
		return team ?? null;
	}

	async findByName(name: string): Promise<Team | null> {
		const [team] = await this.load('t.name_key = ?', [nameKey(name)]);
		return team ?? null;
	}

	async save(team: Team): Promise<void> {
		const state = team.toState();
		await this.database.transaction(async () => {
			await upsertRow(
				this.database,
				{ table: 'teams', key: ['id'] },
				{
					id: state.id,
					name: state.name,
					name_key: nameKey(state.name),
					created_at: state.createdAt.toISOString(),
					updated_at: state.updatedAt.toISOString(),
				},
			);
			await this.database.run('DELETE FROM team_members WHERE team_id = ?', [state.id]);
			for (const userId of state.memberIds) {
				await this.database.run(
					'INSERT INTO team_members (team_id, user_id) VALUES (?, ?)',
					[state.id, userId],
				);
			}
		});
	}

	async delete(teamId: EntityId): Promise<boolean> {
		return (await this.database.run('DELETE FROM teams WHERE id = ?', [teamId])) > 0;
	}

	private async load(condition: string, params: readonly string[]): Promise<readonly Team[]> {
		const [teams, members] = await Promise.all([
			this.database.all(
				`SELECT t.* FROM teams t WHERE ${condition} ORDER BY t.name_key, t.id`,
				params,
			),
			this.database.all(
				`SELECT m.* FROM team_members m JOIN teams t ON t.id = m.team_id
				 WHERE ${condition} ORDER BY m.team_id, m.user_id`,
				params,
			),
		]);
		const byTeam = new Map<string, EntityId[]>();
		for (const row of members) {
			const reader = new RowReader(row);
			const teamId = reader.text('team_id');
			byTeam.set(teamId, [...(byTeam.get(teamId) ?? []), reader.entityId('user_id')]);
		}
		return teams.map((row) => {
			const reader = new RowReader(row);
			const id = reader.entityId('id');
			return Team.rehydrate({
				id,
				name: reader.text('name'),
				memberIds: byTeam.get(id) ?? [],
				createdAt: reader.date('created_at'),
				updatedAt: reader.date('updated_at'),
			});
		});
	}
}

function nameKey(name: string): string {
	return name.trim().toLocaleLowerCase();
}
