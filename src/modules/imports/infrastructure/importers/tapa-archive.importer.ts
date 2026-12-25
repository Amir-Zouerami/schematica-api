import { Injectable } from '@nestjs/common';

import type { ImporterPreviewInput } from '@/modules/imports/application/types/importer-preview.input';
import type { ImporterPreviewResult } from '@/modules/imports/application/types/importer-preview.result';
import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';

import { CollectionOpenApiGeneratorService } from './collection/collection-openapi-generator.service';
import { TapaArchiveParserService } from './tapa/tapa-archive-parser.service';

/** Converts a TAPA `.tapa` archive to OpenAPI through the shared import pipeline. */
@Injectable()
export class TapaArchiveImporter implements Importer {
	readonly sourceFormat = 'tapa-archive' as const;

	private readonly parser = new TapaArchiveParserService();
	private readonly generator = new CollectionOpenApiGeneratorService();

	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	async preview(input: ImporterPreviewInput): Promise<ImporterPreviewResult> {
		const archive = this.parser.parse(input.content);
		const parsed = await this.parseOpenApiDocument.execute({
			sourceFormat: 'json',
			content: JSON.stringify(this.generator.generate(archive)),
			...(input.lintPolicy === undefined ? {} : { lintPolicy: input.lintPolicy }),
		});

		return {
			document: parsed.document,
			warnings: [...parsed.warnings, ...archive.warnings.map(toOpenApiWarning)],
			environments: archive.environments ?? [],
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
