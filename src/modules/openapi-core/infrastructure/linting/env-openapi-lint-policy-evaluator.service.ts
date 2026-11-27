import { Injectable } from '@nestjs/common';

import type {
	OpenApiLintPolicyEvaluationInput,
	OpenApiLintPolicyEvaluator,
	OpenApiLintPolicyResult,
} from '@/modules/openapi-core/application/types/openapi-lint-policy-evaluator.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

import { EnvService } from '@/platform/config/env.service';

/**
 * Turns categorized findings into warnings or blockers. Style advice never blocks in any mode, so a
 * document is only ever rejected for violating the OpenAPI specification itself, and only when the
 * installation or project opted into `strict`.
 */
@Injectable()
export class EnvOpenApiLintPolicyEvaluatorService implements OpenApiLintPolicyEvaluator {
	constructor(private readonly env: EnvService) {}

	evaluate(input: OpenApiLintPolicyEvaluationInput): OpenApiLintPolicyResult {
		return evaluateIssues(input.issues, input.policy ?? this.env.validationPolicy);
	}
}

function evaluateIssues(
	issues: readonly OpenApiValidationIssue[],
	policy: OpenApiLintPolicy,
): OpenApiLintPolicyResult {
	if (policy === 'off') return { warnings: [], blockingIssues: [] };

	const blockingIssues =
		policy === 'strict'
			? issues
					.filter((issue) => issue.category === 'spec')
					.map((issue): OpenApiValidationIssue => ({ ...issue, severity: 'error' }))
			: [];

	return {
		warnings:
			policy === 'strict' ? issues.filter((issue) => issue.category !== 'spec') : issues,
		blockingIssues,
	};
}
