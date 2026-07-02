import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ParseOpenApiDocumentUseCase } from '../application/use-cases/parse-openapi-document.use-case';
import { ParseOpenApiPreviewDto } from './dto/parse-openapi-preview.dto';
import { OpenApiParsePreviewResponseDto } from './dto/openapi-parse-preview-response.dto';
import { toOpenApiParsePreviewResponse } from './mappers/openapi-preview-response.mapper';

/**
 * HTTP preview surface for the OpenAPI core. It performs no persistence and exists so importers can
 * be tested through the public API before the import-job pipeline is added.
 */
@ApiTags('OpenAPI Core')
@Controller('openapi')
export class OpenApiCoreController {
	constructor(private readonly parseOpenApiDocument: ParseOpenApiDocumentUseCase) {}

	@Post('parse-preview')
	@ApiOperation({ summary: 'Parse an OpenAPI document without saving it' })
	async parsePreview(
		@Body() body: ParseOpenApiPreviewDto,
	): Promise<OpenApiParsePreviewResponseDto> {
		const result = await this.parseOpenApiDocument.execute({
			content: body.content,
			sourceFormat: body.sourceFormat,
			...(body.lintPolicy === undefined ? {} : { lintPolicy: body.lintPolicy }),
		});

		return toOpenApiParsePreviewResponse(result);
	}
}
