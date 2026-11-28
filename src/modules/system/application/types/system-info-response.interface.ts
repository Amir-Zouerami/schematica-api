import type { AuthMode, ReleaseArtifactKind } from '@/platform/config/env.schema';

export interface SystemInfoResponse {
	readonly application: {
		readonly name: string;
		readonly version: string;
		readonly publicUrl: string;
		readonly nodeEnv: string;
	};
	readonly api: {
		readonly routePrefix: string;
		readonly docs: {
			readonly enabled: boolean;
			readonly path: string | null;
			readonly jsonPath: string | null;
		};
		readonly contracts: {
			readonly version: string;
			readonly requestIdHeader: string;
			readonly contractHeader: string;
			readonly appVersionHeader: string;
			readonly etagHeader: string;
			readonly errorEnvelopeVersion: string;
			readonly errorEnvelopeFields: readonly string[];
			readonly apiDocumentEtagFormat: string;
			readonly activeDocumentRevisionField: string;
			readonly activeDocumentEtagField: string;
			readonly importApplyPreconditionField: string;
			readonly exportSourceRevisionField: string;
			readonly exportSourceEtagField: string;
			readonly cors: {
				readonly allowedRequestHeaders: readonly string[];
				readonly exposedResponseHeaders: readonly string[];
			};
		};
	};
	readonly auth: {
		readonly mode: AuthMode;
		readonly developmentHeadersEnabled: boolean;
		readonly sessionTtlSeconds: number;
		readonly gitlabEnabled: boolean;
		readonly emailVerificationByMail: boolean;
	};
	readonly frontend: {
		readonly assetsEnabled: boolean;
		readonly spaFallbackEnabled: boolean;
	};
	readonly features: {
		readonly openApiEditor: boolean;
		readonly docsViewer: boolean;
		readonly imports: boolean;
		readonly exports: boolean;
		readonly comments: boolean;
		readonly notifications: boolean;
		readonly collaboration: boolean;
		readonly websocketOptional: boolean;
	};
	readonly release: {
		readonly artifactKind: ReleaseArtifactKind;
		readonly channel: string;
		readonly commitSha: string | null;
		readonly buildTime: string | null;
	};
	readonly runtime: {
		readonly javascriptRuntime: string;
		readonly startedAt: string;
	};
}
