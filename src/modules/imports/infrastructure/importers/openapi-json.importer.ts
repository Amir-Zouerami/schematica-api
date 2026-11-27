import { Injectable } from '@nestjs/common';

import type { ImporterPreviewInput } from '@/modules/imports/application/types/importer-preview.input';
import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';

/**
 * OpenAPI JSON import plugin. It adapts the generic import plugin contract to the OpenAPI core
 * parser without persisting anything or depending on project state.
 */
@Injectable()
export class OpenApiJsonImporter implements Importer {
	readonly sourceFormat = 'openapi-json' as const;

	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	async preview(input: ImporterPreviewInput): Promise<ParseOpenApiDocumentResult> {
		return this.parseOpenApiDocument.execute({
			sourceFormat: 'json',
			content: input.content,
			...(input.lintPolicy === undefined ? {} : { lintPolicy: input.lintPolicy }),
		});
	}
}
