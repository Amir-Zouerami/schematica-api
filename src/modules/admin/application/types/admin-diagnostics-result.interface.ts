import type { ExportFormat } from '@/modules/exports/domain/types/export-format.type';
import type { ImportSourceFormat } from '@/modules/imports/domain/types/import-source-format.type';
import type {
	OpenApiComponentSectionMetric,
	OpenApiComponentSectionName,
} from '@/modules/openapi-core/domain/types/openapi-document-metrics.interface';
import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import type { PlatformDiagnostics } from '@/platform/diagnostics/types/platform-diagnostics.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface AdminDiagnosticsProjectDocumentSummary {
	readonly revision: number;
	readonly title: string;
	readonly version: string;
	readonly openapiVersion: string;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly componentCount: number;
	readonly webhookCount: number;
	readonly updatedAt: string;
}

export interface AdminDiagnosticsProjectSummary {
	readonly projectId: EntityId;
	readonly name: string;
	readonly validationPolicy: OpenApiLintPolicy;
	readonly hasDocument: boolean;
	readonly document: AdminDiagnosticsProjectDocumentSummary | null;
	readonly importJobCount: number;
	readonly exportJobCount: number;
	readonly latestImportAt: string | null;
	readonly latestExportAt: string | null;
	readonly updatedAt: string;
}

export interface AdminDiagnosticsInstanceSummary {
	readonly projectCount: number;
	readonly listedProjectCount: number;
	readonly projectScanLimit: number;
	readonly projectScanTruncated: boolean;
	readonly projectsWithDocuments: number;
	readonly projectsWithoutDocuments: number;
	readonly validationPolicies: Record<OpenApiLintPolicy, number>;
}

export interface AdminDiagnosticsDocumentSummary {
	readonly currentDocumentCount: number;
	readonly revisionCount: number;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly componentCount: number;
	readonly componentGroups: readonly OpenApiComponentSectionMetric[];
	readonly webhookCount: number;
	readonly serverCount: number;
	readonly tagCount: number;
	readonly securitySchemeCount: number;
}

export interface AdminDiagnosticsImportFormatSummary {
	readonly sourceFormat: ImportSourceFormat;
	readonly count: number;
}

export interface AdminDiagnosticsExportFormatSummary {
	readonly format: ExportFormat;
	readonly count: number;
}

export interface AdminDiagnosticsRecentJobSummary {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly projectName: string;
	readonly kind: 'import' | 'export';
	readonly format: ImportSourceFormat | ExportFormat;
	readonly status: string;
	readonly warningCount: number;
	readonly createdAt: string;
	readonly completedAt: string | null;
}

export interface AdminDiagnosticsWarningSummary {
	readonly projectId: EntityId;
	readonly projectName: string;
	readonly jobId: EntityId;
	readonly jobKind: 'import' | 'export';
	readonly code: string;
	readonly message: string;
	readonly path: string | null;
	readonly createdAt: string;
}

export interface AdminDiagnosticsJobSummary {
	readonly importJobCount: number;
	readonly previewedImportJobCount: number;
	readonly appliedImportJobCount: number;
	readonly importWarningCount: number;
	readonly importFormats: readonly AdminDiagnosticsImportFormatSummary[];
	readonly exportJobCount: number;
	readonly completedExportJobCount: number;
	readonly exportWarningCount: number;
	readonly exportedArtifactCharacterCount: number;
	readonly exportFormats: readonly AdminDiagnosticsExportFormatSummary[];
	readonly recentJobs: readonly AdminDiagnosticsRecentJobSummary[];
	readonly recentWarnings: readonly AdminDiagnosticsWarningSummary[];
}

export interface AdminDiagnosticsResult {
	readonly generatedAt: string;
	readonly platform: PlatformDiagnostics;
	readonly instance: AdminDiagnosticsInstanceSummary;
	readonly documents: AdminDiagnosticsDocumentSummary;
	readonly jobs: AdminDiagnosticsJobSummary;
	readonly projects: readonly AdminDiagnosticsProjectSummary[];
}

export const adminDiagnosticsComponentKinds: readonly OpenApiComponentSectionName[] = [
	'schemas',
	'responses',
	'parameters',
	'examples',
	'requestBodies',
	'headers',
	'securitySchemes',
	'links',
	'callbacks',
	'pathItems',
];
