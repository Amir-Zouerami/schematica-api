export const apiContractVersion = 'backend-alpha-v1';
export const requestIdHeader = 'x-request-id';
export const apiContractHeader = 'x-schematica-api-contract';
export const appVersionHeader = 'x-schematica-version';
export const etagHeader = 'etag';
export const apiErrorEnvelopeVersion = 'v1';
export const apiDocumentEtagFormat = 'W/\"api-document-revision-{revision}\"';

export const corsAllowedRequestHeaders = [
	'authorization',
	'content-type',
	'if-match',
	requestIdHeader,
	'x-schematica-user-id',
	'x-schematica-user-name',
	'x-schematica-user-email',
] as const;

export const retryAfterHeader = 'retry-after';

export const corsExposedResponseHeaders = [
	requestIdHeader,
	apiContractHeader,
	appVersionHeader,
	etagHeader,
	retryAfterHeader,
] as const;
