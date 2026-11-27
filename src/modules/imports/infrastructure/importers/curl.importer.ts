import { Injectable } from '@nestjs/common';

import type { ImporterPreviewInput } from '@/modules/imports/application/types/importer-preview.input';
import type { Importer } from '@/modules/imports/application/types/importer.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { ParseOpenApiDocumentResult } from '@/modules/openapi-core/application/types/parse-openapi-document.result';

import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';

import { CurlCommandParserService } from './curl/curl-command-parser.service';
import { CurlOpenApiGeneratorService } from './curl/curl-openapi-generator.service';

/**
 * cURL import plugin that avoids WebAssembly entirely. It converts the HTTP semantics of a cURL
 * command into OpenAPI JSON, then routes that generated document through the same OpenAPI core
 * parser/normalizer/validator used by native OpenAPI imports.
 */
@Injectable()
export class CurlImporter implements Importer {
	readonly sourceFormat = 'curl' as const;

	private readonly parser = new CurlCommandParserService();
	private readonly generator = new CurlOpenApiGeneratorService();

	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	async preview(input: ImporterPreviewInput): Promise<ParseOpenApiDocumentResult> {
		const command = this.parser.parse(input.content);
		const generated = this.generator.generate(command);
		const parsed = await this.parseOpenApiDocument.execute({
			sourceFormat: 'json',
			content: JSON.stringify(generated.document),
			...(input.lintPolicy === undefined ? {} : { lintPolicy: input.lintPolicy }),
		});

		return {
			document: parsed.document,
			warnings: [...parsed.warnings, ...toOpenApiWarnings(generated.warnings)],
		};
	}
}

function toOpenApiWarnings(
	warnings: readonly { readonly code: string; readonly message: string }[],
): readonly OpenApiValidationIssue[] {
	return warnings.map((warning) => ({
		severity: 'warning' as const,
		category: 'style' as const,
		code: warning.code,
		message: warning.message,
		path: '$.x-schematica-import.curl',
	}));
}
