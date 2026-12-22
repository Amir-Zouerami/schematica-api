import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { NamespaceAccess } from '@/modules/namespaces/application/types/namespace-access.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { NAMESPACE_ACCESS } from '@/modules/namespaces/application/tokens/namespaces.tokens';
import { projectEtag } from '@/modules/projects/domain/project-etag';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ProjectReadModel } from '../types/project-read-model.interface';
import type { ProjectRepository } from '../types/project-repository.interface';
import type { UpdateProjectCommand } from '../types/update-project.command';

import { assertNameIsFree } from '../assert-name-is-free';
import { toProjectReadModel } from '../project.mapper';
import { PROJECT_REPOSITORY } from '../types/project-repository.token';

/**
 * Updates project metadata after a membership authorization check. Undefined fields stay unchanged;
 * null description explicitly clears the description.
 */
@Injectable()
export class UpdateProjectUseCase implements UseCase<UpdateProjectCommand, ProjectReadModel> {
	constructor(
		@Inject(PROJECT_REPOSITORY) private readonly projectRepository: ProjectRepository,
		@Inject(CLOCK) private readonly clock: Clock,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(NAMESPACE_ACCESS)
		private readonly namespaceAccess: NamespaceAccess,
	) {}

	async execute(command: UpdateProjectCommand): Promise<ProjectReadModel> {
		return this.transactions.withTransaction(
			async () => {
				const project = await this.projectRepository.findById(command.projectId);
				if (project === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
				}

				await this.authorizeProjectAction.execute({
					projectId: command.projectId,
					actorUserId: command.actor.userId,
					permission: 'project.update',
				});

				if (projectEtag(project.updatedAt.toISOString()) !== command.expectedEtag) {
					throw new ApplicationError(
						'PRECONDITION_FAILED',
						'The project changed since it was loaded.',
					);
				}

				const moving =
					command.namespaceId !== undefined &&
					command.namespaceId !== project.namespaceId;
				if (command.namespaceId !== undefined && moving) {
					// A move changes who inherits access, which is the owners' to decide.
					await this.authorizeProjectAction.execute({
						projectId: command.projectId,
						actorUserId: command.actor.userId,
						permission: 'project.members.manage',
					});
					await this.namespaceAccess.requireCanCreateProjects(
						command.namespaceId,
						command.actor.userId,
					);
				}

				const fromNamespaceId = project.namespaceId;
				project.update(
					{
						...(command.namespaceId === undefined
							? {}
							: { namespaceId: command.namespaceId }),
						...(command.name === undefined ? {} : { name: command.name }),
						...(command.description === undefined
							? {}
							: { description: command.description }),
						...(command.validation === undefined
							? {}
							: { validation: command.validation }),
						...(command.links === undefined ? {} : { links: command.links }),
					},
					this.clock.now(),
				);
				assertNameIsFree(
					await this.projectRepository.findByName(project.namespaceId, project.name),
					project,
				);
				await this.projectRepository.save(project);
				await this.audit.execute({
					projectId: project.id,
					action: 'project.updated',
					actor: {
						type: 'user',
						id: command.actor.userId,
						displayName: command.actor.displayName,
					},
					subject: { type: 'project', id: project.id },
					summary: moving
						? `Moved the project ${project.name} to another namespace.`
						: `Updated the project ${project.name}.`,
					...(moving
						? { metadata: { fromNamespaceId, toNamespaceId: project.namespaceId } }
						: {}),
				});

				const counts = await this.projectRepository.operationCounts([project.id]);

				return toProjectReadModel(project, counts.get(project.id) ?? 0);
			},
			{ label: 'project.update' },
		);
	}
}
