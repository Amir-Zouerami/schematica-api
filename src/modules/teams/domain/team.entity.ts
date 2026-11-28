import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { DomainError } from '@/shared/domain/domain-error';
import { createEntityId } from '@/shared/domain/entity-id';

import type { TeamState } from './types/team-state.interface';

const maximumNameLength = 80;

/** A named group of people that can be given access to projects together. */
export class Team {
	private constructor(private readonly state: TeamState) {}

	static create(input: {
		readonly name: string;
		readonly memberIds: readonly EntityId[];
		readonly now: Date;
	}): Team {
		return new Team({
			id: createEntityId(),
			name: normalizeName(input.name),
			memberIds: [...new Set(input.memberIds)],
			createdAt: input.now,
			updatedAt: input.now,
		});
	}

	static rehydrate(state: TeamState): Team {
		return new Team(state);
	}

	get id(): EntityId {
		return this.state.id;
	}

	get name(): string {
		return this.state.name;
	}

	change(
		input: { readonly name?: string; readonly memberIds?: readonly EntityId[] },
		now: Date,
	): Team {
		return new Team({
			...this.state,
			...(input.name === undefined ? {} : { name: normalizeName(input.name) }),
			...(input.memberIds === undefined ? {} : { memberIds: [...new Set(input.memberIds)] }),
			// Always later than before, so every saved state has its own `If-Match` value.
			updatedAt: new Date(Math.max(now.getTime(), this.state.updatedAt.getTime() + 1)),
		});
	}

	toState(): TeamState {
		return { ...this.state, memberIds: [...this.state.memberIds] };
	}
}

function normalizeName(value: string): string {
	const name = value.trim();
	if (name.length === 0 || name.length > maximumNameLength) {
		throw new DomainError(
			'DOMAIN_RULE_VIOLATION',
			`A team name has 1 to ${maximumNameLength} characters.`,
		);
	}
	return name;
}
