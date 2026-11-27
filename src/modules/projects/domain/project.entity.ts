import type { EntityId } from '@/shared/domain/types/entity-id.type';

import {
	openApiLintPolicies,
	type OpenApiLintPolicy,
} from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import { DomainError } from '@/shared/domain/domain-error';

import type { ProjectState } from './types/project-state.interface';
import type { ProjectUpdateInput } from './types/project-update.input';
import type { ProjectValidationSettings } from './types/project-validation-settings.interface';

const maximumNameLength = 120;
const maximumDescriptionLength = 1_000;
const defaultValidationSettings: ProjectValidationSettings = { lintPolicy: 'warn' };

/**
 * Project aggregate root. It protects project-level invariants before persistence, HTTP, or import
 * flows can observe invalid state.
 */
export class Project {
	private constructor(private state: ProjectState) {}

	static create(input: {
		readonly id: EntityId;
		readonly name: string;
		readonly description?: string | null;
		readonly validation?: Partial<ProjectValidationSettings>;
		readonly createdAt: Date;
	}): Project {
		const normalizedName = normalizeName(input.name);
		const normalizedDescription = normalizeDescription(input.description ?? null);

		return new Project({
			id: input.id,
			name: normalizedName,
			description: normalizedDescription,
			validation: normalizeValidation(input.validation),
			createdAt: input.createdAt,
			updatedAt: input.createdAt,
		});
	}

	static rehydrate(state: ProjectState): Project {
		return new Project({
			...state,
			validation: normalizeValidation(state.validation),
		});
	}

	get id(): EntityId {
		return this.state.id;
	}

	get name(): string {
		return this.state.name;
	}

	get description(): string | null {
		return this.state.description;
	}

	get validation(): ProjectValidationSettings {
		return { ...this.state.validation };
	}

	get createdAt(): Date {
		return this.state.createdAt;
	}

	get updatedAt(): Date {
		return this.state.updatedAt;
	}

	/**
	 * Applies partial project edits while preserving the difference between an omitted description and
	 * an explicit clear operation. Project validation settings are stored with the aggregate because
	 * import strictness is a team/project decision, not a process-wide transport detail.
	 */
	update(input: ProjectUpdateInput, updatedAt: Date): void {
		const nextState: ProjectState = {
			...this.state,
			updatedAt,
			...(input.name === undefined ? {} : { name: normalizeName(input.name) }),
			...(input.description === undefined
				? {}
				: { description: normalizeDescription(input.description) }),
			...(input.validation === undefined
				? {}
				: {
						validation: normalizeValidation({
							...this.state.validation,
							...input.validation,
						}),
					}),
		};

		this.state = nextState;
	}

	toState(): ProjectState {
		return {
			...this.state,
			validation: { ...this.state.validation },
		};
	}
}

function normalizeName(value: string): string {
	const normalized = value.trim();

	if (normalized.length === 0) {
		throw new DomainError('DOMAIN_RULE_VIOLATION', 'Project name is required.');
	}

	if (normalized.length > maximumNameLength) {
		throw new DomainError('DOMAIN_RULE_VIOLATION', 'Project name is too long.', {
			maximumLength: maximumNameLength,
		});
	}

	return normalized;
}

function normalizeDescription(value: string | null): string | null {
	if (value === null) return null;

	const normalized = value.trim();
	if (normalized.length === 0) return null;

	if (normalized.length > maximumDescriptionLength) {
		throw new DomainError('DOMAIN_RULE_VIOLATION', 'Project description is too long.', {
			maximumLength: maximumDescriptionLength,
		});
	}

	return normalized;
}

function normalizeValidation(
	value: Partial<ProjectValidationSettings> | undefined,
): ProjectValidationSettings {
	return {
		lintPolicy: normalizeLintPolicy(value?.lintPolicy ?? defaultValidationSettings.lintPolicy),
	};
}

function normalizeLintPolicy(value: OpenApiLintPolicy): OpenApiLintPolicy {
	if (openApiLintPolicies.includes(value)) return value;

	throw new DomainError('DOMAIN_RULE_VIOLATION', 'Unsupported project validation lint policy.', {
		allowedPolicies: openApiLintPolicies,
	});
}
