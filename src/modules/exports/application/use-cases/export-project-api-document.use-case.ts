import { Inject, Injectable } from '@nestjs/common';

import type { ProjectAuthorizer } from '@/modules/access-control/application/types/project-authorizer.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ApiEnvironmentRepository } from '@/modules/api-environments/application/types/api-environment-repository.interface';
import type { AuditEventRepository } from '@/modules/audit-log/application/types/audit-event-repository.interface';
import type {
	ExportEnvironmentVariableState,
	ExportOptionsState,
} from '@/modules/exports/domain/types/export-options-state.interface';
import type { ExportWarning } from '@/modules/exports/domain/types/export-warning.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { PROJECT_AUTHORIZER } from '@/modules/access-control/application/tokens/access-control.tokens';
import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { API_ENVIRONMENT_REPOSITORY } from '@/modules/api-environments/application/tokens/api-environments.tokens';
import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_EVENT_REPOSITORY } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';
import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type {
	NormalizeEnvironmentBaseUrlInput,
	NormalizeEnvironmentVariablesInput,
} from '../types/export-environment-normalization.interface';
import type { ExportJobRepository } from '../types/export-job-repository.interface';
import type { ExportProjectApiDocumentCommand } from '../types/export-project-api-document.command';
import type { ExportProjectApiDocumentResult } from '../types/export-project-api-document.result';
import type { ExporterRegistry } from '../types/exporter-registry.interface';

import { buildSelectedOperationWarnings } from '../support/export-selected-operation-warnings';
import { EXPORT_JOB_REPOSITORY, EXPORTER_REGISTRY } from '../tokens/exports.tokens';

/**
 * Exports the current project API document through the exporter plugin registry. The use-case owns
 * project existence, project authorization, document lookup, and option normalization so exporters
 * remain pure format adapters rather than mini application services.
 */
@Injectable()
export class ExportProjectApiDocumentUseCase implements UseCase<
	ExportProjectApiDocumentCommand,
	ExportProjectApiDocumentResult
> {
	constructor(
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(API_ENVIRONMENT_REPOSITORY)
		private readonly environments: ApiEnvironmentRepository,
		@Inject(EXPORTER_REGISTRY)
		private readonly exporterRegistry: ExporterRegistry,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(PROJECT_AUTHORIZER)
		private readonly authorizeProjectAction: ProjectAuthorizer,
	) {}

	async execute(
		command: ExportProjectApiDocumentCommand,
	): Promise<ExportProjectApiDocumentResult> {
		const project = await this.projects.findById(command.projectId);

		if (project === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Project was not found.');
		}

		await this.authorizeProjectAction.execute({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			permission: 'export.create',
		});
		if (command.environmentId !== undefined) {
			await this.authorizeProjectAction.execute({
				projectId: command.projectId,
				actorUserId: command.actor.userId,
				permission: 'environment.read',
			});
		}

		const document = await this.documents.findCurrentByProjectId(command.projectId);

		if (document === null) {
			throw new ApplicationError(
				'RESOURCE_NOT_FOUND',
				'This project has no API document yet. Import one first.',
			);
		}

		const exporter = this.exporterRegistry.getExporter(command.format);
		const normalizedExport = await this.normalizeOptions(command, document.document.document);
		const artifact = exporter.exportDocument(document, normalizedExport.options);
		const createdAt = this.clock.now();
		const sourceDocumentRevision = document.revision;
		const generatedArtifact = {
			...artifact,
			warnings: [...artifact.warnings, ...normalizedExport.warnings],
			metadata: {
				...artifact.metadata,
				generatedAt: createdAt.toISOString(),
				sourceDocumentRevision,
				sourceDocumentEtag: formatApiDocumentEtag(sourceDocumentRevision),
				...(command.environmentId === undefined ? {} : { containsEnvironment: true }),
			},
		};
		const exportJob = ExportJob.create({
			projectId: command.projectId,
			actorUserId: command.actor.userId,
			artifact: generatedArtifact,
			createdAt,
		});

		await this.transactions.withTransaction(
			async () => {
				await this.exportJobs.save(exportJob);
				await this.auditEvents.append(
					AuditEvent.create({
						id: createEntityId(),
						projectId: command.projectId,
						action: 'project.export_created',
						actor: toAuditActor(command.actor),
						subject: { type: 'export_job', id: exportJob.id },
						summary: `Exported ${generatedArtifact.fileName}.`,
						metadata: {
							format: command.format,
							fileName: generatedArtifact.fileName,
							contentType: generatedArtifact.contentType,
							warningCount: generatedArtifact.warnings.length,
							operationCount: generatedArtifact.metadata.operationCount,
						},
						occurredAt: createdAt,
					}),
				);
			},
			{ label: 'project.export' },
		);

		return {
			exportJobId: exportJob.id,
			createdAt: createdAt.toISOString(),
			...generatedArtifact,
		};
	}

	private async normalizeOptions(
		command: ExportProjectApiDocumentCommand,
		document: OpenApiJsonObject,
	): Promise<{
		readonly options: ExportOptionsState;
		readonly warnings: readonly ExportWarning[];
	}> {
		const environment =
			command.environmentId === undefined
				? null
				: await this.environments.findById(command.environmentId);

		if (
			command.environmentId !== undefined &&
			(environment === null || environment.projectId !== command.projectId)
		) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Export environment was not found.');
		}

		const includeEnvironment = command.includeEnvironment ?? true;
		const includeSecretEnvironmentValues = command.includeSecretEnvironmentValues ?? false;
		const environmentState = environment?.toState() ?? null;
		const environmentVariables = normalizeEnvironmentVariables({
			variables: environmentState?.variables ?? [],
			includeSecretValues: includeSecretEnvironmentValues,
		});
		const explicitBaseUrl = normalizeExplicitBaseUrl(command.baseUrl);
		const baseUrlVariable = environmentState?.variables.find(
			(variable) => variable.key.toLowerCase() === 'baseurl',
		);
		const baseUrl =
			explicitBaseUrl ??
			normalizeEnvironmentBaseUrl({
				variable: baseUrlVariable,
				includeSecretValue: includeSecretEnvironmentValues,
			});
		const normalizedSelectedOperations = normalizeSelectedOperations(
			command.selectedOperations ?? [],
		);
		const warnings = [
			...(includeEnvironment
				? buildSecretEnvironmentWarnings({
						variables: environmentState?.variables ?? [],
						includeSecretValues: includeSecretEnvironmentValues,
					})
				: []),
			...buildSelectedOperationWarnings({
				document,
				selectedOperations: normalizedSelectedOperations,
			}),
		];

		return {
			options: {
				includeResponseExamples: command.includeResponseExamples ?? true,
				includeSchemas: command.includeSchemas ?? true,
				includeEnvironment,
				includeSecretEnvironmentValues,
				grouping: command.grouping ?? 'tag',
				baseUrl,
				environmentName: environmentState?.name ?? null,
				environmentVariables,
				selectedOperations: normalizedSelectedOperations,
			},
			warnings,
		};
	}
}

function normalizeEnvironmentVariables(
	input: NormalizeEnvironmentVariablesInput,
): readonly ExportEnvironmentVariableState[] {
	return input.variables.map((variable) => ({
		key: variable.key,
		value: variable.secret && !input.includeSecretValues ? '' : variable.value,
		enabled: variable.enabled,
		secret: variable.secret,
	}));
}

function normalizeExplicitBaseUrl(value: string | undefined): string | null {
	const trimmed = value?.trim();
	return trimmed === undefined || trimmed.length === 0 ? null : trimmed;
}

function normalizeEnvironmentBaseUrl(input: NormalizeEnvironmentBaseUrlInput): string {
	if (input.variable === undefined) return '{{baseUrl}}';
	if (input.variable.secret && !input.includeSecretValue) return '{{baseUrl}}';
	const normalized = input.variable.value.trim();
	return normalized.length === 0 ? '{{baseUrl}}' : normalized;
}

function buildSecretEnvironmentWarnings(
	input: NormalizeEnvironmentVariablesInput,
): readonly ExportWarning[] {
	if (input.includeSecretValues) return [];
	return input.variables
		.filter((variable) => variable.secret && variable.enabled)
		.map((variable) => ({
			code: 'SECRET_ENVIRONMENT_VALUE_OMITTED',
			message: `Secret environment variable ${variable.key} was exported without its value.`,
			path: `environment.variables.${variable.key}`,
		}));
}

function normalizeSelectedOperations(
	operations: readonly { readonly path: string; readonly method: string }[],
): readonly { readonly path: string; readonly method: string }[] {
	const uniqueOperations = new Map<string, { readonly path: string; readonly method: string }>();

	for (const operation of operations) {
		const path = operation.path.trim();
		const method = operation.method.trim().toLowerCase();
		if (path.length === 0 || method.length === 0) continue;
		uniqueOperations.set(`${method} ${path}`, { path, method });
	}

	return Array.from(uniqueOperations.values()).sort((left, right) => {
		const pathComparison = left.path.localeCompare(right.path);
		return pathComparison === 0 ? left.method.localeCompare(right.method) : pathComparison;
	});
}
