import { Inject, Injectable } from '@nestjs/common';

import type { OpenApiDocumentParser } from '@/modules/openapi-core/application/types/openapi-document-parser.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocument } from '@/modules/openapi-core/domain/openapi-document.entity';
import { ApplicationError } from '@/shared/application/application-error';

import type { OpenApiLintPolicyEvaluator } from '../types/openapi-lint-policy-evaluator.interface';
import type { OpenApiLinter } from '../types/openapi-linter.interface';
import type { OpenApiNormalizer } from '../types/openapi-normalizer.interface';
import type { OpenApiParser } from '../types/openapi-parser.interface';
import type { OpenApiStructuralValidator } from '../types/openapi-structural-validator.interface';
import type { ParseOpenApiDocumentCommand } from '../types/parse-openapi-document.command';
import type { ParseOpenApiDocumentResult } from '../types/parse-openapi-document.result';

import {
	OPENAPI_JSON_PARSER,
	OPENAPI_LINT_POLICY_EVALUATOR,
	OPENAPI_LINTER,
	OPENAPI_NORMALIZER,
	OPENAPI_STRUCTURAL_VALIDATOR,
	OPENAPI_YAML_PARSER,
} from '../tokens/openapi-core.tokens';
import { buildOpenApiDocumentState } from './support/build-openapi-document-state';

/**
 * Parses and validates an OpenAPI document without saving anything. Structural validation remains
 * mandatory because Schematica cannot edit malformed documents safely; style linting is policy-driven
 * so imported customer files are not rejected merely for documentation-quality issues.
 */
@Injectable()
export class ParseOpenApiDocumentUseCase
	implements
		OpenApiDocumentParser,
		UseCase<ParseOpenApiDocumentCommand, ParseOpenApiDocumentResult>
{
	constructor(
		@Inject(OPENAPI_JSON_PARSER)
		private readonly jsonParser: OpenApiParser,
		@Inject(OPENAPI_YAML_PARSER)
		private readonly yamlParser: OpenApiParser,
		@Inject(OPENAPI_NORMALIZER)
		private readonly normalizer: OpenApiNormalizer,
		@Inject(OPENAPI_STRUCTURAL_VALIDATOR)
		private readonly structuralValidator: OpenApiStructuralValidator,
		@Inject(OPENAPI_LINTER)
		private readonly linter: OpenApiLinter,
		@Inject(OPENAPI_LINT_POLICY_EVALUATOR)
		private readonly lintPolicy: OpenApiLintPolicyEvaluator,
	) {}

	async execute(command: ParseOpenApiDocumentCommand): Promise<ParseOpenApiDocumentResult> {
		const parser = this.resolveParser(command.sourceFormat);
		const parsed = parser.parse(command.content);

		if (!parsed.ok) {
			throw new ApplicationError('VALIDATION_FAILED', parsed.error.message, {
				details: { parseFailure: parsed.error },
			});
		}

		const normalized = this.normalizer.normalize(parsed.value);
		const structuralValidation = this.structuralValidator.validate(normalized);
		const structuralErrors = structuralValidation.issues.filter(
			(issue) => issue.severity === 'error',
		);

		if (structuralErrors.length > 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				`The document is not a usable OpenAPI specification: ${describeFirstIssue(structuralErrors)}`,
				{
					details: { issues: structuralErrors },
				},
			);
		}

		const lintPolicyResult = this.lintPolicy.evaluate({
			issues: await this.linter.lint(normalized),
			...(command.lintPolicy === undefined ? {} : { policy: command.lintPolicy }),
		});

		if (lintPolicyResult.blockingIssues.length > 0) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				`The document was refused by the strict validation setting: ${describeFirstIssue(lintPolicyResult.blockingIssues)} Set the project's validation of imported files to Warn to import it anyway.`,
				{
					details: { issues: lintPolicyResult.blockingIssues },
				},
			);
		}

		const document = OpenApiDocument.create(buildOpenApiDocumentState(normalized));
		const structuralWarnings = structuralValidation.issues.filter(
			(issue) => issue.severity !== 'error',
		);

		return {
			document: document.toState(),
			warnings: [...structuralWarnings, ...lintPolicyResult.warnings],
		};
	}

	private resolveParser(
		sourceFormat: ParseOpenApiDocumentCommand['sourceFormat'],
	): OpenApiParser {
		if (sourceFormat === 'json') return this.jsonParser;
		if (sourceFormat === 'yaml') return this.yamlParser;

		throw new ApplicationError(
			'UNPROCESSABLE_OPERATION',
			'Unsupported OpenAPI source format.',
			{
				details: { sourceFormat },
			},
		);
	}
}

/** The first problem, with where it is, and how many more there are. */
function describeFirstIssue(issues: readonly OpenApiValidationIssue[]): string {
	const [first] = issues;
	if (first === undefined) return 'no details were given.';
	const where = first.path === '' ? '' : ` (at ${first.path})`;
	const others = issues.length - 1;
	const more =
		others === 0
			? ''
			: ` ${String(others)} other problem${others === 1 ? '' : 's'} follow${others === 1 ? 's' : ''}.`;
	return `${first.message.replace(/\.$/, '')}${where}.${more}`;
}
