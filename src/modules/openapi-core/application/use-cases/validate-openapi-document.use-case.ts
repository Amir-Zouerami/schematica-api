import { Inject, Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import type { UseCase } from '@/shared/application/types/use-case.interface';
import {
	OPENAPI_LINTER,
	OPENAPI_LINT_POLICY_EVALUATOR,
	OPENAPI_NORMALIZER,
	OPENAPI_STRUCTURAL_VALIDATOR,
} from '../tokens/openapi-core.tokens';
import type { OpenApiLintPolicyEvaluator } from '../types/openapi-lint-policy-evaluator.interface';
import type { OpenApiLinter } from '../types/openapi-linter.interface';
import type { OpenApiNormalizer } from '../types/openapi-normalizer.interface';
import type { OpenApiStructuralValidator } from '../types/openapi-structural-validator.interface';
import type { ValidateOpenApiDocumentCommand } from '../types/validate-openapi-document.command';
import type { ValidateOpenApiDocumentResult } from '../types/validate-openapi-document.result';

/**
 * Produces a non-throwing validation report for saved documents. Import/parse flows still throw on
 * unusable documents, but editor panels need a stable report even when strict lint policy would block
 * a future import or save operation.
 */
@Injectable()
export class ValidateOpenApiDocumentUseCase implements UseCase<
	ValidateOpenApiDocumentCommand,
	ValidateOpenApiDocumentResult
> {
	constructor(
		@Inject(OPENAPI_NORMALIZER)
		private readonly normalizer: OpenApiNormalizer,
		@Inject(OPENAPI_STRUCTURAL_VALIDATOR)
		private readonly structuralValidator: OpenApiStructuralValidator,
		@Inject(OPENAPI_LINTER)
		private readonly linter: OpenApiLinter,
		@Inject(OPENAPI_LINT_POLICY_EVALUATOR)
		private readonly lintPolicyEvaluator: OpenApiLintPolicyEvaluator,
		private readonly env: EnvService,
	) {}

	execute(command: ValidateOpenApiDocumentCommand): Promise<ValidateOpenApiDocumentResult> {
		const lintPolicy = command.lintPolicy ?? this.env.validationPolicy;
		const normalized = this.normalizer.normalize(command.document);
		const structuralReport = this.structuralValidator.validate(normalized);
		const structuralErrors = structuralReport.issues.filter(
			(issue) => issue.severity === 'error',
		);
		const structuralWarnings = structuralReport.issues.filter(
			(issue) => issue.severity === 'warning',
		);
		const lintResult = this.lintPolicyEvaluator.evaluate({
			issues: this.linter.lint(normalized),
			policy: lintPolicy,
		});

		return Promise.resolve({
			valid: structuralErrors.length === 0 && lintResult.blockingIssues.length === 0,
			lintPolicy,
			issueCounts: {
				structuralErrors: structuralErrors.length,
				structuralWarnings: structuralWarnings.length,
				lintWarnings: lintResult.warnings.length,
				lintBlocking: lintResult.blockingIssues.length,
			},
			issues: {
				structural: structuralReport.issues,
				lintWarnings: lintResult.warnings,
				lintBlocking: lintResult.blockingIssues,
			},
		});
	}
}
