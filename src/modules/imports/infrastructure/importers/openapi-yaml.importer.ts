import { Injectable } from '@nestjs/common';

import type { ImporterPreviewInput } from '@/modules/imports/application/types/importer-preview.input';
import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';

/**
 * OpenAPI YAML import plugin. YAML remains a first-class import source rather than being folded into
 * JSON parsing, which lets parse errors and future YAML-specific policies stay isolated.
 */
@Injectable()
export class OpenApiYamlImporter implements Importer {
	readonly sourceFormat = 'openapi-yaml' as const;

	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	async preview(input: ImporterPreviewInput): Promise<ParseOpenApiDocumentResult> {
		return this.parseOpenApiDocument.execute({
			sourceFormat: 'yaml',
			content: input.content,
			...(input.lintPolicy === undefined ? {} : { lintPolicy: input.lintPolicy }),
		});
	}
}
