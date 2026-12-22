import { Inject, Injectable } from '@nestjs/common';

import type { ProjectOwnerGranter } from '@/modules/access-control/application/types/project-owner-granter.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { NamespaceAccess } from '@/modules/namespaces/application/types/namespace-access.interface';
import type { ProjectCreator } from '@/modules/projects/application/types/project-creator.interface';
import type { AccountDirectory } from '@/shared/application/types/account-directory.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_OWNER_GRANTER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { NAMESPACE_ACCESS } from '@/modules/namespaces/application/tokens/namespaces.tokens';
import { Project } from '@/modules/projects/domain/project.entity';
import { ApplicationError } from '@/shared/application/application-error';
import { ACCOUNT_DIRECTORY } from '@/shared/application/tokens/account-directory.token';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { CreateProjectCommand } from '../types/create-project.command';
import type { ProjectReadModel } from '../types/project-read-model.interface';
import type { ProjectRepository } from '../types/project-repository.interface';

import { assertNameIsFree } from '../assert-name-is-free';
import { toProjectReadModel } from '../project.mapper';
import { PROJECT_REPOSITORY } from '../types/project-repository.token';

/**
 * Creates a project shell before any OpenAPI document exists. The creator becomes the first owner so
 * every project-scoped use-case can immediately rely on membership-based authorization.
 */
@Injectable()
export class CreateProjectUseCase
	implements ProjectCreator, UseCase<CreateProjectCommand, ProjectReadModel>
{
	constructor(
		@Inject(PROJECT_REPOSITORY) private readonly projectRepository: ProjectRepository,
		@Inject(CLOCK) private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(PROJECT_OWNER_GRANTER)
		private readonly grantProjectOwner: ProjectOwnerGranter,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(ACCOUNT_DIRECTORY)
		private readonly accounts: AccountDirectory,
		@Inject(NAMESPACE_ACCESS)
		private readonly namespaceAccess: NamespaceAccess,
	) {}

	async execute(command: CreateProjectCommand): Promise<ProjectReadModel> {
		const account = await this.accounts.findUser(command.actor.userId);
		if (account?.systemRole === 'guest') {
			throw new ApplicationError('FORBIDDEN', 'Guests cannot create projects.');
		}

		await this.namespaceAccess.requireCanCreateProjects(
			command.namespaceId,
			command.actor.userId,
		);

		const project = Project.create({
			id: createEntityId(),
			namespaceId: command.namespaceId,
			name: command.name,
			description: command.description ?? null,
			...(command.validation === undefined ? {} : { validation: command.validation }),
			...(command.links === undefined ? {} : { links: command.links }),
			createdAt: this.clock.now(),
		});

		await this.transactions.withTransaction(
			async () => {
				assertNameIsFree(
					await this.projectRepository.findByName(project.namespaceId, project.name),
					project,
				);
				await this.projectRepository.save(project);
				await this.grantProjectOwner.execute({
					projectId: project.id,
					ownerUserId: command.actor.userId,
				});
				await this.audit.execute({
					projectId: project.id,
					action: 'project.created',
					actor: {
						type: 'user',
						id: command.actor.userId,
						displayName: command.actor.displayName,
					},
					subject: { type: 'project', id: project.id },
					summary: `Created the project ${project.name}.`,
				});
			},
			{ label: 'project.create' },
		);

		return toProjectReadModel(project, 0);
	}
}
