import type { ValidateOpenApiDocumentCommand } from './validate-openapi-document.command';
import type { ValidateOpenApiDocumentResult } from './validate-openapi-document.result';

/** Reports on a saved document without refusing it. */
export interface OpenApiDocumentValidator {
	execute(command: ValidateOpenApiDocumentCommand): Promise<ValidateOpenApiDocumentResult>;
}
