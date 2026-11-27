import type { Team } from '@/modules/teams/domain/team.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface TeamRepository {
	list(): Promise<readonly Team[]>;
	findById(teamId: EntityId): Promise<Team | null>;
	/** Team names are unique regardless of case. */
	findByName(name: string): Promise<Team | null>;
	save(team: Team): Promise<void>;
	delete(teamId: EntityId): Promise<boolean>;
}
