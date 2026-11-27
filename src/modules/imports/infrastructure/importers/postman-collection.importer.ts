import { Injectable } from '@nestjs/common';

import type { ImporterPreviewInput } from '@/modules/imports/application/types/importer-preview.input';
import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';

import { CollectionOpenApiGeneratorService } from './collection/collection-openapi-generator.service';
import { PostmanCollectionParserService } from './postman/postman-collection-parser.service';

/**
 * Postman Collection import plugin. It converts collection requests and response examples to
 * OpenAPI before using the shared OpenAPI parser, so persistence remains format-neutral.
 */
@Injectable()
export class PostmanCollectionImporter implements Importer {
	readonly sourceFormat = 'postman-collection' as const;

	private readonly parser = new PostmanCollectionParserService();
	private readonly generator = new CollectionOpenApiGeneratorService();

	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	async preview(input: ImporterPreviewInput): Promise<ParseOpenApiDocumentResult> {
		const parsedCollection = this.parser.parse(input.content);
		const generatedDocument = this.generator.generate(parsedCollection);
		const parsed = await this.parseOpenApiDocument.execute({
			sourceFormat: 'json',
			content: JSON.stringify(generatedDocument),
			...(input.lintPolicy === undefined ? {} : { lintPolicy: input.lintPolicy }),
		});

		return {
			document: parsed.document,
			warnings: [...parsed.warnings, ...parsedCollection.warnings.map(toOpenApiWarning)],
		};
	}
}

function toOpenApiWarning(warning: {
	readonly code: string;
	readonly message: string;
	readonly path: string;
}): OpenApiValidationIssue {
	return {
		severity: 'warning',
		category: 'style',
		code: warning.code,
		message: warning.message,
		path: warning.path,
	};
}
