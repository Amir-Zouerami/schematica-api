import { ApplicationError } from '@/shared/application/application-error';

const REVISION_ETAG_PATTERN =
	/^W\/"api-document-revision-(\d+)"$|^"api-document-revision-(\d+)"$|^"(\d+)"$/u;

/**
 * Formats the active document revision as a weak ETag. Weak ETags are enough here because the token
 * protects semantic document revisions, not byte-for-byte OpenAPI serialization.
 */
export function formatApiDocumentEtag(revision: number): string {
	return `W/"api-document-revision-${revision}"`;
}

/**
 * Formats the If-Match value a client must send when applying an import preview. A null current
 * revision means no active document exists yet, so revision 0 is the explicit first-write sentinel.
 */
export function formatApiDocumentApplyPreconditionEtag(currentRevision: number | null): string {
	return formatApiDocumentEtag(currentRevision ?? 0);
}

/**
 * Parses If-Match into the expected active-document revision. A missing header is rejected so editor
 * writes must opt into concurrency protection instead of accidentally overwriting newer state.
 * Revision 0 is reserved for first document creation from an import preview when no active API
 * document exists yet.
 */
export function parseApiDocumentIfMatchHeader(headerValue: string | undefined): number {
	if (headerValue === undefined || headerValue.trim().length === 0) {
		throw new ApplicationError(
			'PRECONDITION_REQUIRED',
			'If-Match header is required for API document updates.',
		);
	}

	const firstHeaderValue = headerValue.split(',')[0]?.trim();
	if (firstHeaderValue === undefined) {
		throw new ApplicationError(
			'PRECONDITION_REQUIRED',
			'If-Match header is required for API document updates.',
		);
	}

	const match = REVISION_ETAG_PATTERN.exec(firstHeaderValue);
	const revisionText = match?.[1] ?? match?.[2] ?? match?.[3];
	if (revisionText === undefined) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'If-Match header must contain an API document revision ETag.',
		);
	}

	const revision = Number.parseInt(revisionText, 10);
	if (!Number.isInteger(revision) || revision < 0) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'If-Match revision must be a non-negative integer.',
		);
	}

	return revision;
}
