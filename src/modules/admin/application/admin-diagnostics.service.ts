import { Inject, Injectable } from '@nestjs/common';

import type { PlatformDiagnosticsProvider } from '@/modules/admin/application/types/platform-diagnostics-provider.interface';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import type { ExportJob } from '@/modules/exports/domain/export-job.entity';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { ImportJob } from '@/modules/imports/domain/import-job.entity';
import type {
	OpenApiComponentSectionMetric,
	OpenApiComponentSectionName,
} from '@/modules/openapi-core/domain/types/openapi-document-metrics.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Project } from '@/modules/projects/domain/project.entity';

import { PLATFORM_DIAGNOSTICS_PROVIDER } from '@/modules/admin/application/tokens/admin.tokens';
import { API_DOCUMENT_REPOSITORY } from '@/modules/api-documents/application/tokens/api-documents.tokens';
import { EXPORT_JOB_REPOSITORY } from '@/modules/exports/application/tokens/exports.tokens';
import {
	type ExportFormat,
	exportFormats,
} from '@/modules/exports/domain/types/export-format.type';
import { IMPORT_JOB_REPOSITORY } from '@/modules/imports/application/tokens/imports.tokens';
import {
	type ImportSourceFormat,
	importSourceFormats,
} from '@/modules/imports/domain/types/import-source-format.type';
import { collectOpenApiDocumentMetrics } from '@/modules/openapi-core/domain/openapi-document-metrics';
import {
	openApiLintPolicies,
	type OpenApiLintPolicy,
} from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import { PROJECT_REPOSITORY } from '@/modules/projects/application/types/project-repository.token';

import type {
	AdminDiagnosticsDocumentSummary,
	AdminDiagnosticsExportFormatSummary,
	AdminDiagnosticsImportFormatSummary,
	AdminDiagnosticsJobSummary,
	AdminDiagnosticsProjectSummary,
	AdminDiagnosticsRecentJobSummary,
	AdminDiagnosticsResult,
	AdminDiagnosticsWarningSummary,
} from './types/admin-diagnostics-result.interface';

const projectScanLimit = 10_000;
const recentItemLimit = 10;

/** Builds an admin-only instance view without importing route modules or storage adapters. */
@Injectable()
export class AdminDiagnosticsService {
	constructor(
		@Inject(PLATFORM_DIAGNOSTICS_PROVIDER)
		private readonly platformDiagnostics: PlatformDiagnosticsProvider,
		@Inject(PROJECT_REPOSITORY)
		private readonly projects: ProjectRepository,
		@Inject(API_DOCUMENT_REPOSITORY)
		private readonly documents: ApiDocumentRepository,
		@Inject(IMPORT_JOB_REPOSITORY)
		private readonly importJobs: ImportJobRepository,
		@Inject(EXPORT_JOB_REPOSITORY)
		private readonly exportJobs: ExportJobRepository,
	) {}

	async getDiagnostics(): Promise<AdminDiagnosticsResult> {
		const [platform, projectPage] = await Promise.all([
			this.platformDiagnostics.getDiagnostics(),
			this.projects.list({ page: 1, pageSize: projectScanLimit }),
		]);

		const projectDiagnostics = await Promise.all(
			projectPage.items.map((project) => this.inspectProject(project)),
		);

		const documentSummary = summarizeDocuments(projectDiagnostics);
		const jobSummary = summarizeJobs(projectDiagnostics);

		return {
			generatedAt: new Date().toISOString(),
			platform,
			instance: {
				projectCount: projectPage.meta.totalItems,
				listedProjectCount: projectDiagnostics.length,
				projectScanLimit,
				projectScanTruncated: projectPage.meta.totalItems > projectDiagnostics.length,
				projectsWithDocuments: projectDiagnostics.filter(
					(project) => project.summary.hasDocument,
				).length,
				projectsWithoutDocuments: projectDiagnostics.filter(
					(project) => !project.summary.hasDocument,
				).length,
				validationPolicies: countValidationPolicies(
					projectDiagnostics.map((item) => item.project),
				),
			},
			documents: documentSummary,
			jobs: jobSummary,
			projects: projectDiagnostics.map((project) => project.summary),
		};
	}

	private async inspectProject(project: Project): Promise<ProjectInspection> {
		const [document, revisions, imports, exports] = await Promise.all([
			this.documents.findCurrentByProjectId(project.id),
			this.documents.listRevisionsByProjectId(project.id),
			this.importJobs.listByProjectId(project.id),
			this.exportJobs.listByProjectId(project.id),
		]);
		const metrics =
			document === null ? null : collectOpenApiDocumentMetrics(document.document.document);
		const latestImport = imports[0] ?? null;
		const latestExport = exports[0] ?? null;

		return {
			project,
			document,
			revisionCount: revisions.length,
			metrics,
			imports,
			exports,
			summary: {
				projectId: project.id,
				name: project.name,
				validationPolicy: project.validation.lintPolicy,
				hasDocument: document !== null,
				document:
					document === null || metrics === null
						? null
						: {
								revision: document.revision,
								title: document.document.title,
								version: document.document.version,
								openapiVersion: document.document.openapiVersion,
								pathCount: metrics.pathCount,
								operationCount: metrics.operationCount,
								componentCount: metrics.componentCount,
								webhookCount: metrics.webhookCount,
								updatedAt: document.updatedAt.toISOString(),
							},
				importJobCount: imports.length,
				exportJobCount: exports.length,
				latestImportAt: latestImport?.createdAt.toISOString() ?? null,
				latestExportAt: latestExport?.createdAt.toISOString() ?? null,
				updatedAt: project.updatedAt.toISOString(),
			},
		};
	}
}

interface ProjectInspection {
	readonly project: Project;
	readonly document: Awaited<ReturnType<ApiDocumentRepository['findCurrentByProjectId']>>;
	readonly revisionCount: number;
	readonly metrics: ReturnType<typeof collectOpenApiDocumentMetrics> | null;
	readonly imports: readonly ImportJob[];
	readonly exports: readonly ExportJob[];
	readonly summary: AdminDiagnosticsProjectSummary;
}

function countValidationPolicies(projects: readonly Project[]): Record<OpenApiLintPolicy, number> {
	const counts = Object.fromEntries(openApiLintPolicies.map((policy) => [policy, 0])) as Record<
		OpenApiLintPolicy,
		number
	>;
	for (const project of projects) counts[project.validation.lintPolicy] += 1;
	return counts;
}

function summarizeDocuments(
	projects: readonly ProjectInspection[],
): AdminDiagnosticsDocumentSummary {
	const componentCounts = new Map<OpenApiComponentSectionName, number>();
	let currentDocumentCount = 0;
	let revisionCount = 0;
	let pathCount = 0;
	let operationCount = 0;
	let schemaCount = 0;
	let componentCount = 0;
	let webhookCount = 0;
	let serverCount = 0;
	let tagCount = 0;
	let securitySchemeCount = 0;

	for (const project of projects) {
		revisionCount += project.revisionCount;
		if (project.metrics === null) continue;
		currentDocumentCount += 1;
		pathCount += project.metrics.pathCount;
		operationCount += project.metrics.operationCount;
		schemaCount += project.metrics.schemaCount;
		componentCount += project.metrics.componentCount;
		webhookCount += project.metrics.webhookCount;
		serverCount += project.metrics.serverCount;
		tagCount += project.metrics.tagCount;
		securitySchemeCount += project.metrics.securitySchemeCount;
		for (const group of project.metrics.componentGroups) {
			componentCounts.set(group.kind, (componentCounts.get(group.kind) ?? 0) + group.count);
		}
	}

	return {
		currentDocumentCount,
		revisionCount,
		pathCount,
		operationCount,
		schemaCount,
		componentCount,
		componentGroups: [...componentCounts.entries()]
			.map(
				([kind, count]): OpenApiComponentSectionMetric => ({
					kind,
					count,
				}),
			)
			.sort((left, right) => left.kind.localeCompare(right.kind)),
		webhookCount,
		serverCount,
		tagCount,
		securitySchemeCount,
	};
}

function summarizeJobs(projects: readonly ProjectInspection[]): AdminDiagnosticsJobSummary {
	const importFormats = new Map<ImportSourceFormat, number>(
		importSourceFormats.map((format) => [format, 0]),
	);
	const exportFormatCounts = new Map<ExportFormat, number>(
		exportFormats.map((format) => [format, 0]),
	);
	const recentJobs: AdminDiagnosticsRecentJobSummary[] = [];
	const recentWarnings: AdminDiagnosticsWarningSummary[] = [];

	let importJobCount = 0;
	let previewedImportJobCount = 0;
	let appliedImportJobCount = 0;
	let importWarningCount = 0;
	let exportJobCount = 0;
	let completedExportJobCount = 0;
	let exportWarningCount = 0;
	let exportedArtifactCharacterCount = 0;

	for (const project of projects) {
		for (const importJob of project.imports) {
			importJobCount += 1;
			if (importJob.status === 'previewed') previewedImportJobCount += 1;
			if (importJob.status === 'applied') appliedImportJobCount += 1;
			importWarningCount += importJob.warnings.length;
			importFormats.set(
				importJob.sourceFormat,
				(importFormats.get(importJob.sourceFormat) ?? 0) + 1,
			);
			recentJobs.push({
				id: importJob.id,
				projectId: project.project.id,
				projectName: project.project.name,
				kind: 'import',
				format: importJob.sourceFormat,
				status: importJob.status,
				warningCount: importJob.warnings.length,
				createdAt: importJob.createdAt.toISOString(),
				completedAt: importJob.appliedAt?.toISOString() ?? null,
			});
			for (const warning of importJob.warnings) {
				recentWarnings.push({
					projectId: project.project.id,
					projectName: project.project.name,
					jobId: importJob.id,
					jobKind: 'import',
					code: warning.code,
					message: warning.message,
					path: warning.path,
					createdAt: importJob.createdAt.toISOString(),
				});
			}
		}

		for (const exportJob of project.exports) {
			exportJobCount += 1;
			completedExportJobCount += 1;
			exportWarningCount += exportJob.artifact.warnings.length;
			exportedArtifactCharacterCount += exportJob.artifact.content.length;
			exportFormatCounts.set(
				exportJob.artifact.format,
				(exportFormatCounts.get(exportJob.artifact.format) ?? 0) + 1,
			);
			recentJobs.push({
				id: exportJob.id,
				projectId: project.project.id,
				projectName: project.project.name,
				kind: 'export',
				format: exportJob.artifact.format,
				status: exportJob.status,
				warningCount: exportJob.artifact.warnings.length,
				createdAt: exportJob.createdAt.toISOString(),
				completedAt: exportJob.artifact.metadata.generatedAt,
			});
			for (const warning of exportJob.artifact.warnings) {
				recentWarnings.push({
					projectId: project.project.id,
					projectName: project.project.name,
					jobId: exportJob.id,
					jobKind: 'export',
					code: warning.code,
					message: warning.message,
					path: warning.path ?? null,
					createdAt: exportJob.createdAt.toISOString(),
				});
			}
		}
	}

	return {
		importJobCount,
		previewedImportJobCount,
		appliedImportJobCount,
		importWarningCount,
		importFormats: mapImportFormatCounts(importFormats),
		exportJobCount,
		completedExportJobCount,
		exportWarningCount,
		exportedArtifactCharacterCount,
		exportFormats: mapExportFormatCounts(exportFormatCounts),
		recentJobs: recentJobs
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
			.slice(0, recentItemLimit),
		recentWarnings: recentWarnings
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
			.slice(0, recentItemLimit),
	};
}

function mapImportFormatCounts(
	counts: ReadonlyMap<ImportSourceFormat, number>,
): readonly AdminDiagnosticsImportFormatSummary[] {
	return importSourceFormats.map((sourceFormat) => ({
		sourceFormat,
		count: counts.get(sourceFormat) ?? 0,
	}));
}

function mapExportFormatCounts(
	counts: ReadonlyMap<ExportFormat, number>,
): readonly AdminDiagnosticsExportFormatSummary[] {
	return exportFormats.map((format) => ({ format, count: counts.get(format) ?? 0 }));
}
