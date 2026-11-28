import type { EnvService } from '@/platform/config/env.service';

/** The configuration the web client is allowed to know about. */
export type SystemSettings = Pick<
	EnvService,
	| 'apiDocsEnabled'
	| 'apiDocsJsonRoutePath'
	| 'apiDocsRoutePath'
	| 'apiRoutePrefix'
	| 'appName'
	| 'appPublicUrl'
	| 'appVersion'
	| 'authAllowDevelopmentHeaders'
	| 'authMode'
	| 'authSessionTtlSeconds'
	| 'frontendAssetsEnabled'
	| 'gitlabClientId'
	| 'gitlabClientSecret'
	| 'mailFrom'
	| 'smtpHost'
	| 'frontendSpaFallbackEnabled'
	| 'nodeEnv'
>;
