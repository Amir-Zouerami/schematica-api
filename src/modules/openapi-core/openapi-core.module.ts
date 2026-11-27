import { Module } from '@nestjs/common';

import { EnvModule } from '@/platform/config/env.module';

import {
	OPENAPI_JSON_PARSER,
	OPENAPI_LINT_POLICY_EVALUATOR,
	OPENAPI_LINTER,
	OPENAPI_NORMALIZER,
	OPENAPI_STRUCTURAL_VALIDATOR,
	OPENAPI_YAML_PARSER,
} from './application/tokens/openapi-core.tokens';
import { ParseOpenApiDocumentUseCase } from './application/use-cases/parse-openapi-document.use-case';
import { ValidateOpenApiDocumentUseCase } from './application/use-cases/validate-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from './infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { SpectralOpenApiLinterService } from './infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from './infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from './infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from './infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from './infrastructure/validation/basic-openapi-structural-validator.service';
import { OpenApiCoreController } from './presentation/openapi-core.controller';

/**
 * Composition root for OpenAPI parsing, normalization, structural validation, and policy-driven
 * linting. The module keeps style strictness configurable so imports remain tolerant by default.
 */
@Module({
	imports: [EnvModule],
	controllers: [OpenApiCoreController],
	providers: [
		ParseOpenApiDocumentUseCase,
		ValidateOpenApiDocumentUseCase,
		{ provide: OPENAPI_JSON_PARSER, useClass: JsonOpenApiParserService },
		{ provide: OPENAPI_YAML_PARSER, useClass: YamlOpenApiParserService },
		{ provide: OPENAPI_NORMALIZER, useClass: BasicOpenApiNormalizerService },
		{ provide: OPENAPI_STRUCTURAL_VALIDATOR, useClass: BasicOpenApiStructuralValidatorService },
		{ provide: OPENAPI_LINTER, useClass: SpectralOpenApiLinterService },
		{ provide: OPENAPI_LINT_POLICY_EVALUATOR, useClass: EnvOpenApiLintPolicyEvaluatorService },
	],
	exports: [ParseOpenApiDocumentUseCase, ValidateOpenApiDocumentUseCase],
})
export class OpenApiCoreModule {}
