import type { OpenApiDocumentState } from './types/openapi-document-state.interface';

import { InvalidOpenApiDocumentError } from './errors/openapi-document.errors';

/**
 * Domain representation of an OpenAPI document after parsing and normalization. It intentionally
 * exposes metadata and the normalized JSON, but it does not know how the document was imported,
 * stored, linted, or presented over HTTP.
 */
export class OpenApiDocument {
	private constructor(private readonly state: OpenApiDocumentState) {}

	static create(state: OpenApiDocumentState): OpenApiDocument {
		if (state.title.trim().length === 0) {
			throw new InvalidOpenApiDocumentError('OpenAPI info.title must not be empty.');
		}

		if (state.version.trim().length === 0) {
			throw new InvalidOpenApiDocumentError('OpenAPI info.version must not be empty.');
		}

		return new OpenApiDocument(state);
	}

	toState(): OpenApiDocumentState {
		return this.state;
	}
}
