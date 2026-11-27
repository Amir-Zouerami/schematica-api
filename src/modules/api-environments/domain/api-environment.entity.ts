import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';
import { createEntityId } from '@/shared/domain/entity-id';

import type { ApiEnvironmentState } from './types/api-environment-state.interface';
import type { ApiEnvironmentVariableState } from './types/api-environment-variable-state.interface';
import type { ApiEnvironmentWriteInput } from './types/api-environment-write.input';

const variableKeyPattern = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

/**
 * Project environment aggregate. It owns normalization and duplicate-key rules so import/export
 * adapters can use environment values without repeating validation behavior in transport code.
 */
type CompleteEnvironmentInput = Omit<ApiEnvironmentWriteInput, 'variables'> & {
	readonly variables?: readonly ApiEnvironmentVariableState[];
};

export class ApiEnvironment {
	private constructor(private readonly state: ApiEnvironmentState) {}

	static create(projectId: EntityId, input: CompleteEnvironmentInput, now: Date): ApiEnvironment {
		return new ApiEnvironment({
			id: createEntityId(),
			projectId,
			name: normalizeName(input.name),
			description: normalizeDescription(input.description),
			variables: normalizeVariables(input.variables ?? []),
			createdAt: now,
			updatedAt: now,
		});
	}

	static rehydrate(state: ApiEnvironmentState): ApiEnvironment {
		return new ApiEnvironment({ ...state, variables: normalizeVariables(state.variables) });
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get name(): string {
		return this.state.name;
	}

	get variables(): readonly ApiEnvironmentVariableState[] {
		return this.state.variables;
	}

	update(input: CompleteEnvironmentInput, now: Date): ApiEnvironment {
		return new ApiEnvironment({
			...this.state,
			name: normalizeName(input.name),
			description: normalizeDescription(input.description),
			variables: normalizeVariables(input.variables ?? this.state.variables),
			updatedAt: now,
		});
	}

	toState(): ApiEnvironmentState {
		return {
			...this.state,
			createdAt: new Date(this.state.createdAt),
			updatedAt: new Date(this.state.updatedAt),
			variables: this.state.variables.map((variable) => ({ ...variable })),
		};
	}
}

function normalizeName(value: string): string {
	const normalized = value.trim();
	if (normalized.length < 1 || normalized.length > 120) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'Environment name must be between 1 and 120 characters.',
		);
	}
	return normalized;
}

function normalizeDescription(value: string | null | undefined): string | null {
	const normalized = value?.trim();
	return normalized === undefined || normalized.length === 0 ? null : normalized;
}

function normalizeVariables(
	variables: readonly ApiEnvironmentVariableState[],
): readonly ApiEnvironmentVariableState[] {
	const seen = new Set<string>();
	return variables.map((variable) => {
		const key = variable.key.trim();
		if (!variableKeyPattern.test(key)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				`Invalid environment variable key: ${variable.key}`,
			);
		}
		const normalizedKey = key.toLowerCase();
		if (seen.has(normalizedKey)) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				`Duplicate environment variable key: ${key}`,
			);
		}
		seen.add(normalizedKey);
		return {
			key,
			value: variable.value,
			enabled: variable.enabled,
			secret: variable.secret,
			description: normalizeDescription(variable.description),
		};
	});
}
