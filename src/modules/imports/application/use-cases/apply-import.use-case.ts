import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ApiEnvironmentCreator } from '@/modules/api-environments/application/types/api-environment-creator.interface';
import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { ImportApplier } from '@/modules/imports/application/types/import-applier.interface';
import type { ImportJob } from '@/modules/imports/domain/import-job.entity';
import type { ImportApplyMode } from '@/modules/imports/domain/types/import-apply-mode.type';
import type { ImportApplySelection } from '@/modules/imports/domain/types/import-apply-selection.interface';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { assertCurrentRevision } from '@/modules/api-documents/application/support/assert-current-revision';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { API_ENVIRONMENT_CREATOR } from '@/modules/api-environments/application/tokens/api-environments.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';
import { OpenApiImportMergeService } from '@/modules/imports/domain/services/openapi-import-merge.service';
import { OPENAPI_DOCUMENT_PARSER } from '@/modules/openapi-core/application/tokens/openapi-core.tokens';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { ApplyImportCommand } from '../types/apply-import.command';
import type { ApplyImportResult, ImportedEnvironmentOutcome } from '../types/apply-import.result';
import type { ImportApplySelectionSummary } from '../types/import-apply-selection-summary.interface';
import type { ImportJobRepository } from '../types/import-job-repository.interface';

import { IMPORT_JOB_REPOSITORY } from '../tokens/imports.tokens';

/**
 * Applies a staged import to project document state. Apply supports destructive replace and
 * conservative merge mode. In both cases the final OpenAPI JSON is reparsed through the core parser
 * before becoming current so generated documents stay structurally safe.
 */
@Injectable()
export class ApplyImportUseCase
	implements ImportApplier, UseCase<ApplyImportCommand, ApplyImportResult>
{
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
		@Inject(OPENAPI_DOCUMENT_PARSER)
		private readonly parseOpenApiDocument: OpenApiDocumentParser,
		private readonly mergeService: OpenApiImportMergeService,
		private readonly diffService: OpenApiImportDiffService,
		@Inject(AUDIT_RECORDER)
		private readonly recordAuditEvent: AuditRecorder,
		@Inject(API_ENVIRONMENT_CREATOR)
		private readonly environmentCreator: ApiEnvironmentCreator,
	) {}

	async execute(command: ApplyImportCommand): Promise<ApplyImportResult> {
		const project = await this.projects.findById(command.projectId);

		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'import.apply',
		});

		const importJob = await this.importJobs.findById(command.importJobId);

		if (importJob === null || importJob.projectId !== command.projectId) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'Import job was not found for this project.',
			);
		}

		if (importJob.status === 'applied') {
			throw new ApplicationError('RESOURCE_CONFLICT', 'Import job has already been applied.');
		}

		const currentDocument = await this.documents.findCurrentByProjectId(command.projectId);
		if (command.selection !== undefined) {
			if (command.mode !== 'merge') {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Selected import apply is only supported in merge mode.',
				);
			}

			if (command.deleteMissing) {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Selected import apply cannot delete missing OpenAPI keys.',
				);
			}

			if (currentDocument === null) {
				throw new ApplicationError(
					'VALIDATION_FAILED',
					'Selected import apply requires an existing API document.',
				);
			}
		}
		if (currentDocument === null && command.expectedRevision !== 0) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'Active API document is absent; use revision 0 when applying the first import.',
				{
					details: {
						expectedRevision: command.expectedRevision,
						currentRevision: null,
					},
				},
			);
		}

		if (currentDocument !== null && currentDocument.revision !== command.expectedRevision) {
			throw new ApplicationError(
				'PRECONDITION_FAILED',
				'The API document changed since you loaded it, so this edit was not applied. Reload it and make the change again.',
				{
					details: {
						expectedRevision: command.expectedRevision,
						currentRevision: currentDocument.revision,
					},
				},
			);
		}

		const diff = this.diffService.diff(
			currentDocument?.document ?? null,
			importJob.document,
			currentDocument?.revision ?? null,
		);
		const nextDocumentJson = this.mergeService.buildNextDocument(
			command.selection === undefined
				? {
						current: currentDocument?.document ?? null,
						incoming: importJob.document,
						mode: command.mode,
						deleteMissing: command.deleteMissing,
					}
				: {
						current: currentDocument?.document ?? null,
						incoming: importJob.document,
						mode: command.mode,
						deleteMissing: command.deleteMissing,
						selection: command.selection,
					},
		);
		const parsed = await this.parseOpenApiDocument.execute({
			content: JSON.stringify(nextDocumentJson),
			sourceFormat: 'json',
			lintPolicy: project.validation.lintPolicy,
		});
		const importedAt = this.clock.now();
		const nextRevision = currentDocument === null ? 1 : currentDocument.revision + 1;
		const appliedJob = importJob.markApplied(importedAt);

		const environments = await this.transactions.withTransaction(
			async () => {
				await assertCurrentRevision(
					this.documents,
					command.projectId,
					command.expectedRevision,
				);
				await this.documents.saveCurrentDocument({
					projectId: command.projectId,
					sourceImportJobId: importJob.id,
					document: parsed.document,
					revision: nextRevision,
					importedAt,
					updatedAt: importedAt,
				});
				await this.importJobs.save(appliedJob);
				const outcome = await this.importEnvironments(command, importJob);
				await this.recordAuditEvent.execute({
					projectId: command.projectId,
					action: 'project.import_applied',
					actor: toAuditActor(command.actor),
					subject: { type: 'import_job', id: importJob.id },
					summary: describeImport(
						importJob.sourceFormat,
						command.mode,
						currentDocument === null,
					),
					metadata: {
						sourceFormat: importJob.sourceFormat,
						mode: command.mode,
						deleteMissing: command.deleteMissing,
						selectedImport: command.selection !== undefined,
						revision: nextRevision,
						warningCount: importJob.warnings.length,
						diffSummary: diff.summary,
						environmentsCreated: outcome.created.length,
					},
				});
				return outcome;
			},
			{ label: 'import.apply' },
		);

		return {
			projectId: command.projectId,
			importJobId: importJob.id,
			importedAt: importedAt.toISOString(),
			mode: command.mode,
			deleteMissing: command.deleteMissing,
			selection: summarizeSelection(command.selection),
			revision: nextRevision,
			document: parsed.document,
			diff,
			environments,
		};
	}

	/**
	 * Creates the environments the import carried, for people who may manage them. An import is open
	 * to editors, environments are not, so for an editor they are left out and said to be.
	 */
	private async importEnvironments(
		command: ApplyImportCommand,
		importJob: ImportJob,
	): Promise<ImportedEnvironmentOutcome> {
		const created: string[] = [];
		const skipped: { name: string; reason: string }[] = [];
		const leaveOut = (reason: string) => {
			skipped.push(...importJob.environments.map(({ name }) => ({ name, reason })));
			return { created, skipped };
		};
		if (importJob.environments.length === 0) return { created, skipped };
		if (command.selection !== undefined) {
			return leaveOut('Environments are only created when the whole file is applied.');
		}
		if (!(await this.mayManageEnvironments(command))) {
			return leaveOut('Only an owner of the project can create environments.');
		}

		for (const environment of importJob.environments) {
			try {
				await this.environmentCreator.execute({
					actor: command.actor,
					projectId: command.projectId,
					name: environment.name,
					variables: environment.variables.map(
						({ key, value, enabled, secret, description }) => ({
							key,
							value,
							enabled,
							secret,
							description,
						}),
					),
				});
				created.push(environment.name);
			} catch (error) {
				if (!(error instanceof ApplicationError) || error.code === 'FORBIDDEN') throw error;
				skipped.push({
					name: environment.name,
					reason:
						error.code === 'RESOURCE_CONFLICT'
							? 'The project already has an environment with this name.'
							: error.message,
				});
			}
		}
		return { created, skipped };
	}

	private async mayManageEnvironments(command: ApplyImportCommand): Promise<boolean> {
		try {
			await this.authorizeProjectAction.execute({
				projectId: command.projectId,
				actorUserId: command.actor.userId,
				permission: 'environment.manage',
			});
			return true;
		} catch (error) {
			if (error instanceof ApplicationError && error.code === 'FORBIDDEN') return false;
			throw error;
		}
	}
}

function summarizeSelection(
	selection: ImportApplySelection | undefined,
): ImportApplySelectionSummary {
	return {
		selected: selection !== undefined,
		includeMetadata: selection?.includeMetadata === true,
		pathCount: selection?.paths?.length ?? 0,
		operationCount: selection?.operations?.length ?? 0,
		schemaCount: selection?.schemas?.length ?? 0,
		componentCount: selection?.components?.length ?? 0,
		webhookCount: selection?.webhooks?.length ?? 0,
	};
}

const importedThings: Record<ImportSourceFormat, string> = {
	'openapi-json': 'an OpenAPI JSON file',
	'openapi-yaml': 'an OpenAPI YAML file',
	curl: 'a cURL command',
	'postman-collection': 'a Postman collection',
	'insomnia-collection': 'an Insomnia collection',
	'tapa-archive': 'a TAPA archive',
};

function describeImport(format: ImportSourceFormat, mode: ImportApplyMode, first: boolean): string {
	const effect = first
		? 'as the first document'
		: mode === 'merge'
			? 'and merged it into the document'
			: 'in place of the document';
	return `Imported ${importedThings[format]} ${effect}.`;
}
