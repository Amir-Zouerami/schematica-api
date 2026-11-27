import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { projectEtag } from '@/modules/projects/domain/project-etag';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ProjectReadModel } from '../types/project-read-model.interface';
import type { ProjectRepository } from '../types/project-repository.interface';
import type { UpdateProjectCommand } from '../types/update-project.command';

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

				project.update(
					{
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
					summary: `Updated the project ${project.name}.`,
				});

				return toProjectReadModel(project);
			},
			{ label: 'project.update' },
		);
	}
}
