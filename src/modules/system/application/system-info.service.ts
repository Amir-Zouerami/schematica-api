import { Inject, Injectable } from '@nestjs/common';

import {
	apiContractHeader,
	apiContractVersion,
	apiDocumentEtagFormat,
	apiErrorEnvelopeVersion,
	appVersionHeader,
	corsAllowedRequestHeaders,
	corsExposedResponseHeaders,
	etagHeader,
	requestIdHeader,
} from '@/platform/http/api-contract.constants';

import type { ReleaseInfoProvider } from './types/release-info-provider.interface';
import type { RuntimeInfoProvider } from './types/runtime-info-provider.interface';
import type { SystemInfoResponse } from './types/system-info-response.interface';
import type { SystemSettings } from './types/system-settings.interface';

import {
	RELEASE_INFO_PROVIDER,
	RUNTIME_INFO_PROVIDER,
	SYSTEM_SETTINGS,
} from './tokens/system.tokens';

/**
 * Public bootstrap metadata for the web client. This deliberately exposes capability and contract
 * information, not operator diagnostics or persistence internals.
 */
@Injectable()
export class SystemInfoService {
	constructor(
		@Inject(SYSTEM_SETTINGS)
		private readonly env: SystemSettings,
		@Inject(RELEASE_INFO_PROVIDER)
		private readonly releaseInfo: ReleaseInfoProvider,
		@Inject(RUNTIME_INFO_PROVIDER)
		private readonly runtimeInfo: RuntimeInfoProvider,
	) {}

	getInfo(): SystemInfoResponse {
		const release = this.releaseInfo.getDiagnostics();
		const runtime = this.runtimeInfo.getDiagnostics();

		return {
			application: {
				name: this.env.appName,
				version: this.env.appVersion,
				publicUrl: this.env.appPublicUrl,
				nodeEnv: this.env.nodeEnv,
			},
			api: {
				routePrefix: this.env.apiRoutePrefix,
				docs: {
					enabled: this.env.apiDocsEnabled,
					path: this.env.apiDocsEnabled ? this.env.apiDocsRoutePath : null,
					jsonPath: this.env.apiDocsEnabled ? this.env.apiDocsJsonRoutePath : null,
				},
				contracts: {
					version: apiContractVersion,
					requestIdHeader,
					contractHeader: apiContractHeader,
					appVersionHeader,
					etagHeader,
					errorEnvelopeVersion: apiErrorEnvelopeVersion,
					errorEnvelopeFields: [
						'statusCode',
						'errorCode',
						'message',
						'requestId',
						'timestamp',
						'details',
					],
					apiDocumentEtagFormat,
					activeDocumentRevisionField: 'revision',
					activeDocumentEtagField: 'etag',
					importApplyPreconditionField: 'summary.applyPreconditionEtag',
					exportSourceRevisionField: 'metadata.sourceDocumentRevision',
					exportSourceEtagField: 'metadata.sourceDocumentEtag',
					cors: {
						allowedRequestHeaders: [...corsAllowedRequestHeaders],
						exposedResponseHeaders: [...corsExposedResponseHeaders],
					},
				},
			},
			auth: {
				mode: this.env.authMode,
				developmentHeadersEnabled: this.env.authAllowDevelopmentHeaders,
				sessionTtlSeconds: this.env.authSessionTtlSeconds,
				gitlabEnabled: this.env.gitlabClientId !== '' && this.env.gitlabClientSecret !== '',
				emailVerificationByMail: this.env.smtpHost !== '' && this.env.mailFrom !== '',
			},
			frontend: {
				assetsEnabled: this.env.frontendAssetsEnabled,
				spaFallbackEnabled: this.env.frontendSpaFallbackEnabled,
			},
			features: {
				openApiEditor: true,
				docsViewer: true,
				imports: true,
				exports: true,
				comments: true,
				notifications: true,
				collaboration: true,
				websocketOptional: true,
			},
			release: {
				artifactKind: release.artifactKind,
				channel: release.channel,
				commitSha: release.commitSha,
				buildTime: release.buildTime,
			},
			runtime: {
				javascriptRuntime: runtime.javascriptRuntime,
				startedAt: runtime.startedAt,
			},
		};
	}
}
