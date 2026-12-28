import { describe, expect, it, vi } from 'vitest';

vi.mock('@/platform/diagnostics/platform-diagnostics.service', () => ({
	PlatformDiagnosticsService: class PlatformDiagnosticsService {},
}));

import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { ExportJobRepository } from '@/modules/exports/application/types/export-job-repository.interface';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { PlatformDiagnosticsService } from '@/platform/diagnostics/platform-diagnostics.service';

import { AdminDiagnosticsService } from '@/modules/admin/application/admin-diagnostics.service';
import { toExportJobSummary } from '@/modules/exports/application/support/export-job-summary.mapper';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { parseEntityId } from '@/shared/domain/entity-id';

/** Admin diagnostics aggregate platform health, document metrics, and import/export history. */
describe('AdminDiagnosticsService', () => {
	it('summarizes projects, OpenAPI documents, jobs, and recent warnings', async () => {
		const alpha = Project.create({
			id: parseEntityId('11111111-1111-4111-8111-111111111111'),
			namespaceId: defaultNamespaceId,
			name: 'Alpha',
			validation: { lintPolicy: 'strict' },
			links: [],
			createdAt: new Date('2026-01-01T00:00:00.000Z'),
		});
		const beta = Project.create({
			id: parseEntityId('22222222-2222-4222-8222-222222222222'),
			namespaceId: defaultNamespaceId,
			name: 'Beta',
			createdAt: new Date('2026-01-02T00:00:00.000Z'),
		});
		const importJob = ImportJob.create({
			projectId: alpha.id,
			sourceFormat: 'curl',
			document: createOpenApiDocument(),
			warnings: [
				{
					severity: 'warning',
					category: 'spec',
					code: 'UNICODE_QUERY_PRESERVED',
					message: 'Persian query parameter preserved.',
					path: '/paths/~1users/get/parameters/0',
				},
			],
			createdAt: new Date('2026-01-04T00:00:00.000Z'),
		}).markApplied(new Date('2026-01-04T00:05:00.000Z'));
		const exportJob = ExportJob.create({
			projectId: alpha.id,
			actorUserId: parseEntityId('33333333-3333-4333-8333-333333333333'),
			artifact: {
				format: 'postman-collection',
				fileName: 'alpha.postman_collection.json',
				contentType: 'application/json',
				content: '{"info":{"name":"Alpha"}}',
				warnings: [{ code: 'FORM_FILE_OMITTED', message: 'File value omitted.' }],
				metadata: {
					title: 'Alpha API',
					version: '1.0.0',
					operationCount: 1,
					generatedAt: '2026-01-05T00:00:00.000Z',
					sourceDocumentRevision: 2,
					sourceDocumentEtag: 'W/\"api-document-revision-2\"',
				},
			},
			createdAt: new Date('2026-01-05T00:00:00.000Z'),
		});
		const service = new AdminDiagnosticsService(
			createPlatformDiagnostics(),
			createProjectRepository([alpha, beta]),
			createDocumentRepository(alpha.id, createCurrentDocument(alpha.id)),
			createImportRepository(alpha.id, [importJob]),
			createExportRepository(alpha.id, [exportJob]),
		);

		const result = await service.getDiagnostics();

		expect(result.instance.projectCount).toBe(2);
		expect(result.instance.projectsWithDocuments).toBe(1);
		expect(result.instance.validationPolicies.strict).toBe(1);
		expect(result.instance.validationPolicies.warn).toBe(1);
		expect(result.documents.pathCount).toBe(1);
		expect(result.documents.operationCount).toBe(1);
		expect(result.documents.componentCount).toBe(3);
		expect(result.documents.webhookCount).toBe(1);
		expect(result.jobs.importJobCount).toBe(1);
		expect(result.jobs.appliedImportJobCount).toBe(1);
		expect(result.jobs.exportJobCount).toBe(1);
		expect(result.jobs.exportedArtifactCharacterCount).toBeGreaterThan(0);
		expect(result.jobs.recentJobs.map((job) => job.kind)).toEqual(['export', 'import']);
		expect(result.jobs.recentWarnings.map((warning) => warning.code)).toEqual([
			'FORM_FILE_OMITTED',
			'UNICODE_QUERY_PRESERVED',
		]);
		expect(
			result.projects.find((project) => project.projectId === alpha.id)?.document?.title,
		).toBe('Alpha API');
		expect(result.projects.find((project) => project.projectId === beta.id)?.hasDocument).toBe(
			false,
		);
	});
});

function createProjectRepository(projects: readonly Project[]): ProjectRepository {
	return {
		save: async () => undefined,
		findByName: async () => null,
		operationCounts: async () => new Map(),
		findById: async (projectId) =>
			projects.find((candidate) => candidate.id === projectId) ?? null,
		list: async () => ({
			items: projects,
			meta: { page: 1, pageSize: 10_000, totalItems: projects.length, totalPages: 1 },
		}),
		listByIds: async () => ({
			items: projects,
			meta: { page: 1, pageSize: 10_000, totalItems: projects.length, totalPages: 1 },
		}),
		delete: async () => false,
	};
}

function createDocumentRepository(
	projectId: string,
	document: CurrentApiDocumentState,
): ApiDocumentRepository {
	return {
		saveCurrentDocument: async () => undefined,
		findCurrentByProjectId: async (candidateProjectId) =>
			candidateProjectId === projectId ? document : null,
		listRevisionsByProjectId: async (candidateProjectId) =>
			candidateProjectId === projectId
				? [
						{
							projectId: document.projectId,
							sourceImportJobId: document.sourceImportJobId,
							revision: 1,
							title: document.document.title,
							version: document.document.version,
							openapiVersion: document.document.openapiVersion,
							pathCount: document.document.pathCount,
							operationCount: document.document.operationCount,
							schemaCount: document.document.schemaCount,
							createdAt: document.updatedAt,
						},
					]
				: [],
		findRevisionByProjectId: async () => null,
	};
}

function createImportRepository(
	projectId: string,
	jobs: readonly ImportJob[],
): ImportJobRepository {
	return {
		save: async () => undefined,
		findById: async (jobId) => jobs.find((candidate) => candidate.id === jobId) ?? null,
		listByProjectId: async (candidateProjectId) =>
			candidateProjectId === projectId ? jobs : [],
	};
}

function createExportRepository(
	projectId: string,
	jobs: readonly ExportJob[],
): ExportJobRepository {
	return {
		save: async () => undefined,
		findById: async (jobId) => jobs.find((candidate) => candidate.id === jobId) ?? null,
		listByProjectId: async (candidateProjectId) =>
			candidateProjectId === projectId ? jobs : [],
		listSummariesByProjectId: async (candidateProjectId) =>
			candidateProjectId === projectId ? jobs.map(toExportJobSummary) : [],
		deleteByProject: async () => undefined,
	};
}

function createCurrentDocument(projectId: string): CurrentApiDocumentState {
	return {
		projectId: parseEntityId(projectId),
		sourceImportJobId: parseEntityId('44444444-4444-4444-8444-444444444444'),
		document: createOpenApiDocument(),
		revision: 7,
		importedAt: new Date('2026-01-03T00:00:00.000Z'),
		updatedAt: new Date('2026-01-03T00:30:00.000Z'),
	};
}

function createOpenApiDocument(): OpenApiDocumentState {
	return {
		title: 'Alpha API',
		version: '1.0.0',
		openapiVersion: '3.1',
		pathCount: 1,
		operationCount: 1,
		schemaCount: 1,
		document: {
			openapi: '3.1.0',
			info: { title: 'Alpha API', version: '1.0.0' },
			paths: {
				'/users': {
					get: {
						summary: 'لیست کاربران',
						responses: { '200': { description: 'OK' } },
					},
				},
			},
			components: {
				schemas: { User: { type: 'object' } },
				responses: { Unauthorized: { description: 'Unauthorized' } },
				securitySchemes: { BearerAuth: { type: 'http', scheme: 'bearer' } },
			},
			webhooks: {
				orderCreated: { post: { responses: { '200': { description: 'OK' } } } },
			},
			servers: [{ url: 'https://api.example.com' }],
			tags: [{ name: 'users' }],
		},
	};
}

function createPlatformDiagnostics(): PlatformDiagnosticsService {
	return {
		getDiagnostics: async () => ({
			application: {
				name: 'Schematica',
				version: '3.1.0',
				nodeEnv: 'test',
				publicUrl: 'http://localhost:3000',
			},
			api: {
				routePrefix: 'api/v3',
				docsEnabled: true,
				docsPath: 'api/v3/docs',
				docsJsonPath: 'api/v3/docs-json',
			},
			auth: {
				mode: 'development',
				allowDevelopmentHeaders: true,
				sessionTtlSeconds: 1209600,
				userCount: 1,
				adminUserCount: 1,
				activeSessionCount: 1,
				inactiveSessionCount: 0,
				activeApiTokenCount: 0,
				inactiveApiTokenCount: 0,
			},
			database: {
				configuredProvider: 'sqlite',
				connectionState: 'connected',
				configured: true,
				urlConfigured: true,
				redactedUrl: 'file:./data/schematica.sqlite',
				transactional: true,
				schemaVersion: 1,
				adapter: 'sqlite-sql',
				poolMax: 10,
				connectionTimeoutMs: 5000,
				idleTimeoutMs: 10000,
				sslMode: 'disable',
				notes: [],
			},
			validation: { policy: 'warn' },
			links: [],
			logging: {
				level: 'info',
				pretty: true,
				logsDir: './data/logs',
				redactionPathCount: 2,
			},
			runtime: {
				javascriptRuntime: 'node',
				nodeVersion: 'v26.0.0',
				platform: 'linux',
				architecture: 'x64',
				processId: 1,
				startedAt: '2026-01-01T00:00:00.000Z',
				uptimeSeconds: 1,
				workingDirectory: '/app',
				memory: {
					rssBytes: 1,
					heapTotalBytes: 1,
					heapUsedBytes: 1,
					externalBytes: 1,
				},
			},
			release: {
				name: 'schematica-api',
				version: '3.1.0',
				artifactKind: 'source',
				channel: 'local',
				commitSha: 'abc123',
				buildTime: '2026-01-01T00:00:00.000Z',
				releaseRoot: '/app',
				manifestPath: '/app/release-manifest.json',
				manifestFound: true,
				manifestValid: true,
				publicAssetsDirectory: './public',
				stateDirectory: './data/state',
				uploadsDirectory: './data/uploads',
				logsDirectory: './data/logs',
				warnings: [],
			},
			frontend: {
				enabled: true,
				spaFallbackEnabled: true,
				assetsDirectory: '/app/public',
				indexFile: '/app/public/index.html',
				indexFileExists: false,
				cacheSeconds: 31536000,
				skippedRoutePrefixes: ['/api/v3'],
			},
			storage: {
				provider: 'local-filesystem',
				rootDir: './data/uploads',
				publicAssetsDir: './public',
				uploadsDir: './data/uploads',
				logsDir: './data/logs',
				initialized: true,
			},
			persistence: {
				provider: 'sqlite',
				location: 'file:./data/schematica.sqlite',
				transactional: true,
				schemaVersion: 1,
				schemaMigrationCount: 1,
				tables: [],
			},
		}),
	} as unknown as PlatformDiagnosticsService;
}
