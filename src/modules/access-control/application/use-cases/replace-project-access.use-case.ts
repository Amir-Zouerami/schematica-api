import { Inject, Injectable } from '@nestjs/common';

import type {
	ProjectAccessList,
	ProjectAccessView,
} from '@/modules/access-control/domain/types/project-access-list.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { projectAccessEtag } from '@/modules/access-control/domain/project-access-etag';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ProjectAuthorizer } from '../types/project-authorizer.interface';
import type { ProjectGrantRepository } from '../types/project-grant-repository.interface';
import type { ProjectMembershipRepository } from '../types/project-membership-repository.interface';

import {
	PROJECT_AUTHORIZER,
	PROJECT_GRANT_REPOSITORY,
	PROJECT_MEMBERSHIP_REPOSITORY,
} from '../tokens/access-control.tokens';

export interface ReplaceProjectAccessCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	/** The state the caller was looking at, so nobody's change is silently undone. */
	readonly expectedEtag: string;
	readonly access: ProjectAccessList;
}

@Injectable()
export class ReplaceProjectAccessUseCase implements UseCase<
	ReplaceProjectAccessCommand,
	ProjectAccessView
> {
	constructor(
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizer: ProjectAuthorizer,
		@Inject(PROJECT_MEMBERSHIP_REPOSITORY)
		private readonly memberships: ProjectMembershipRepository,
		@Inject(PROJECT_GRANT_REPOSITORY)
		private readonly grants: ProjectGrantRepository,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: ReplaceProjectAccessCommand): Promise<ProjectAccessView> {
		const { actor, projectId, access } = command;
		await this.authorizer.execute({
			projectId,
			actorUserId: actor.userId,
			permission: 'project.members.manage',
		});
		assertConsistent(access);

		return this.transactions.withTransaction(
			async () => {
				const [members, grants] = await Promise.all([
					this.memberships.listByProjectId(projectId),
					this.grants.get(projectId),
				]);
				const current: ProjectAccessList = {
					members: members.map(({ userId, role }) => ({ userId, role })),
					...grants,
				};
				if (projectAccessEtag(current) !== command.expectedEtag) {
					throw new ApplicationError(
						'PRECONDITION_FAILED',
						'The access list changed since it was loaded.',
					);
				}

				const now = this.clock.now();
				const kept = new Set(access.members.map((member) => member.userId));
				for (const member of members) {
					if (!kept.has(member.userId)) {
						await this.memberships.deleteByProjectAndUser(projectId, member.userId);
					}
				}
				for (const { userId, role } of access.members) {
					const existing = members.find((member) => member.userId === userId);
					if (existing?.role === role) continue;
					await this.memberships.save(
						existing === undefined
							? ProjectMembership.create({ projectId, userId, role, createdAt: now })
							: existing.changeRole(role, now),
					);
				}
				await this.grants.replace(projectId, access);
				await this.audit.execute({
					projectId,
					action: 'project.access_updated',
					actor: toAuditActor(actor),
					subject: { type: 'project', id: projectId },
					summary: 'Changed who can access the project.',
					metadata: {
						before: current,
						after: access,
					},
				});
				return { ...access, inherited: await this.grants.getInheritedAccess(projectId) };
			},
			{ label: 'project.replace_access' },
		);
	}
}

function assertConsistent(access: ProjectAccessList): void {
	const unique = (ids: readonly string[]) => new Set(ids).size === ids.length;
	if (
		!unique(access.members.map((member) => member.userId)) ||
		!unique(access.teams.map((team) => team.teamId)) ||
		!unique(access.deniedUserIds)
	) {
		throw new ApplicationError('VALIDATION_FAILED', 'The access list names someone twice.');
	}
	if (!access.members.some((member) => member.role === 'owner')) {
		throw new ApplicationError('VALIDATION_FAILED', 'A project needs at least one owner.');
	}
}
