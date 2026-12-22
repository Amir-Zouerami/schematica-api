import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { DomainError } from '@/shared/domain/domain-error';
import { createEntityId } from '@/shared/domain/entity-id';

import type {
	NamespaceMemberState,
	NamespaceState,
	NamespaceTeamState,
} from './types/namespace-state.interface';

const maximumNameLength = 80;
const maximumDescriptionLength = 500;

export interface NamespaceChange {
	readonly name?: string;
	readonly description?: string | null;
	readonly openCreation?: boolean;
	readonly members?: readonly NamespaceMemberState[];
	readonly teams?: readonly NamespaceTeamState[];
}

/**
 * A group of projects. People and teams given a role on it hold that role on every project inside,
 * unless a project gives them access of its own.
 */
export class Namespace {
	private constructor(private readonly state: NamespaceState) {}

	static create(
		input: NamespaceChange & { readonly name: string; readonly now: Date },
	): Namespace {
		return new Namespace({
			id: createEntityId(),
			name: normalizeName(input.name),
			description: normalizeDescription(input.description ?? null),
			openCreation: input.openCreation ?? false,
			members: normalizeMembers(input.members ?? []),
			teams: normalizeTeams(input.teams ?? []),
			createdAt: input.now,
			updatedAt: input.now,
		});
	}

	static rehydrate(state: NamespaceState): Namespace {
		return new Namespace(state);
	}

	get id(): EntityId {
		return this.state.id;
	}

	get name(): string {
		return this.state.name;
	}

	change(input: NamespaceChange, now: Date): Namespace {
		return new Namespace({
			...this.state,
			...(input.name === undefined ? {} : { name: normalizeName(input.name) }),
			...(input.description === undefined
				? {}
				: { description: normalizeDescription(input.description) }),
			...(input.openCreation === undefined ? {} : { openCreation: input.openCreation }),
			...(input.members === undefined ? {} : { members: normalizeMembers(input.members) }),
			...(input.teams === undefined ? {} : { teams: normalizeTeams(input.teams) }),
			// Always later than before, so every saved state has its own `If-Match` value.
			updatedAt: new Date(Math.max(now.getTime(), this.state.updatedAt.getTime() + 1)),
		});
	}

	toState(): NamespaceState {
		return { ...this.state, members: [...this.state.members], teams: [...this.state.teams] };
	}
}

function normalizeName(value: string): string {
	const name = value.trim();
	if (name.length === 0 || name.length > maximumNameLength) {
		throw new DomainError(
			'DOMAIN_RULE_VIOLATION',
			`A namespace name has 1 to ${maximumNameLength} characters.`,
		);
	}
	return name;
}

function normalizeDescription(value: string | null): string | null {
	const description = value?.trim() ?? '';
	if (description.length === 0) return null;
	if (description.length > maximumDescriptionLength) {
		throw new DomainError(
			'DOMAIN_RULE_VIOLATION',
			`A namespace description has at most ${maximumDescriptionLength} characters.`,
		);
	}
	return description;
}

function normalizeMembers(
	members: readonly NamespaceMemberState[],
): readonly NamespaceMemberState[] {
	assertUnique(members.map((member) => member.userId));
	return members.map(({ userId, role }) => ({ userId, role }));
}

function normalizeTeams(teams: readonly NamespaceTeamState[]): readonly NamespaceTeamState[] {
	assertUnique(teams.map((team) => team.teamId));
	return teams.map(({ teamId, role }) => ({ teamId, role }));
}

function assertUnique(ids: readonly string[]): void {
	if (new Set(ids).size !== ids.length) {
		throw new DomainError(
			'DOMAIN_RULE_VIOLATION',
			'The same person or team is listed more than once.',
		);
	}
}
