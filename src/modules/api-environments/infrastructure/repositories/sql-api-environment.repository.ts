import { Inject, Injectable } from '@nestjs/common';

import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import type { ApiEnvironmentState } from '@/modules/api-environments/domain/types/api-environment-state.interface';
import type { ApiEnvironmentVariableState } from '@/modules/api-environments/domain/types/api-environment-variable-state.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { SecretCipher } from '@/shared/application/types/secret-cipher.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApiEnvironment } from '@/modules/api-environments/domain/api-environment.entity';
import { readRows, RowReader, toIsoText } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';
import { SECRET_CIPHER } from '@/shared/application/tokens/secret-cipher.token';

/**
 * Environments are stored as a row plus ordered variable rows, so the variable order the user chose
 * is preserved and names are unique per project regardless of case.
 */
@Injectable()
export class SqlApiEnvironmentRepository implements ApiEnvironmentRepository {
	constructor(
		@Inject(SQL_DATABASE) private readonly database: SqlDatabase,
		@Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
	) {}

	async save(environment: ApiEnvironment): Promise<void> {
		const state = environment.toState();

		await this.database.transaction(async () => {
			await upsertRow(
				this.database,
				{ table: 'api_environments', key: ['id'] },
				{
					id: state.id,
					project_id: state.projectId,
					name: state.name,
					name_key: nameKey(state.name),
					description: state.description,
					created_at: toIsoText(state.createdAt),
					updated_at: toIsoText(state.updatedAt),
				},
			);
			await this.database.run(
				'DELETE FROM api_environment_variables WHERE environment_id = ?',
				[state.id],
			);
			for (const [position, variable] of state.variables.entries()) {
				await this.database.run(
					'INSERT INTO api_environment_variables (environment_id, position, key, value, enabled, secret, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
					[
						state.id,
						position,
						variable.key,
						this.cipher.encrypt(variable.value),
						variable.enabled ? 1 : 0,
						variable.secret ? 1 : 0,
						variable.description,
					],
				);
			}
		});
	}

	async findById(environmentId: EntityId): Promise<ApiEnvironment | null> {
		const [environment] = await this.loadEnvironments('e.id = ?', [environmentId]);
		return environment ?? null;
	}

	async findByProjectAndName(projectId: EntityId, name: string): Promise<ApiEnvironment | null> {
		const [environment] = await this.loadEnvironments('e.project_id = ? AND e.name_key = ?', [
			projectId,
			nameKey(name),
		]);
		return environment ?? null;
	}

	listByProject(projectId: EntityId): Promise<readonly ApiEnvironment[]> {
		return this.loadEnvironments('e.project_id = ?', [projectId]);
	}

	async delete(environmentId: EntityId): Promise<boolean> {
		return (
			(await this.database.run('DELETE FROM api_environments WHERE id = ?', [
				environmentId,
			])) > 0
		);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM api_environments WHERE project_id = ?', [projectId]);
	}

	/** Loads matching environments and all their variables in two queries, ordered by name. */
	private async loadEnvironments(
		condition: string,
		params: readonly string[],
	): Promise<readonly ApiEnvironment[]> {
		const [environmentRows, variableRows] = await Promise.all([
			this.database.all(
				`SELECT e.* FROM api_environments e WHERE ${condition} ORDER BY e.name_key, e.id`,
				params,
			),
			this.database.all(
				`SELECT v.* FROM api_environment_variables v
				 JOIN api_environments e ON e.id = v.environment_id
				 WHERE ${condition} ORDER BY v.environment_id, v.position`,
				params,
			),
		]);

		const variablesByEnvironment = new Map<string, ApiEnvironmentVariableState[]>();
		for (const row of variableRows) {
			const reader = new RowReader(row);
			const environmentId = reader.text('environment_id');
			const variables = variablesByEnvironment.get(environmentId) ?? [];
			variables.push({
				key: reader.text('key'),
				value: this.cipher.decrypt(reader.text('value')),
				enabled: reader.boolean('enabled'),
				secret: reader.boolean('secret'),
				description: reader.nullableText('description'),
			});
			variablesByEnvironment.set(environmentId, variables);
		}

		return readRows(environmentRows, (row) =>
			ApiEnvironment.rehydrate(
				toEnvironmentState(row, variablesByEnvironment.get(row.text('id')) ?? []),
			),
		);
	}
}

function nameKey(name: string): string {
	return name.trim().toLowerCase();
}

function toEnvironmentState(
	row: RowReader,
	variables: readonly ApiEnvironmentVariableState[],
): ApiEnvironmentState {
	return {
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		name: row.text('name'),
		description: row.nullableText('description'),
		variables,
		createdAt: row.date('created_at'),
		updatedAt: row.date('updated_at'),
	};
}
