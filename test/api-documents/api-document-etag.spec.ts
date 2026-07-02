import { describe, expect, it } from 'vitest';

import {
	formatApiDocumentApplyPreconditionEtag,
	formatApiDocumentEtag,
	parseApiDocumentIfMatchHeader,
} from '@/modules/api-documents/application/support/api-document-etag';
import { ApplicationError } from '@/shared/application/application-error';

/** API document ETags are the HTTP optimistic-concurrency contract used by editor writes. */
describe('API document ETag support', () => {
	it('formats active document revisions as weak semantic ETags', () => {
		expect(formatApiDocumentEtag(12)).toBe('W/"api-document-revision-12"');
	});

	it('formats import apply preconditions from active document revisions', () => {
		expect(formatApiDocumentApplyPreconditionEtag(7)).toBe('W/"api-document-revision-7"');
		expect(formatApiDocumentApplyPreconditionEtag(null)).toBe('W/"api-document-revision-0"');
	});

	it('parses revision ETags and the first-import revision zero sentinel', () => {
		expect(parseApiDocumentIfMatchHeader('W/"api-document-revision-7"')).toBe(7);
		expect(parseApiDocumentIfMatchHeader('"api-document-revision-8"')).toBe(8);
		expect(parseApiDocumentIfMatchHeader('"9"')).toBe(9);
		expect(parseApiDocumentIfMatchHeader('W/"api-document-revision-0"')).toBe(0);
	});

	it('rejects missing or invalid precondition headers', () => {
		expect(() => parseApiDocumentIfMatchHeader(undefined)).toThrow(ApplicationError);
		expect(() => parseApiDocumentIfMatchHeader('')).toThrow(ApplicationError);
		expect(() => parseApiDocumentIfMatchHeader('W/"api-document-revision--1"')).toThrow(
			ApplicationError,
		);
		expect(() => parseApiDocumentIfMatchHeader('not-an-etag')).toThrow(ApplicationError);
	});
});
