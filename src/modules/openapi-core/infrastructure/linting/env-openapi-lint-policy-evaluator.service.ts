import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import type {
	OpenApiLintPolicyEvaluationInput,
	OpenApiLintPolicyEvaluator,
	OpenApiLintPolicyResult,
} from '@/modules/openapi-core/application/types/openapi-lint-policy-evaluator.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

/**
 * Runtime policy adapter for OpenAPI lint findings. The default `warn` mode protects imports from
 * overly strict style rules; project settings can override the process default during import flows.
 */
@Injectable()
export class EnvOpenApiLintPolicyEvaluatorService implements OpenApiLintPolicyEvaluator {
	constructor(private readonly env: EnvService) {}

	evaluate(input: OpenApiLintPolicyEvaluationInput): OpenApiLintPolicyResult {
		const policy = input.policy ?? this.env.validationPolicy;
		return evaluateIssues(input.issues, policy);
	}
}

function evaluateIssues(
	issues: readonly OpenApiValidationIssue[],
	policy: OpenApiLintPolicy,
): OpenApiLintPolicyResult {
	if (policy === 'off') {
		return { warnings: [], blockingIssues: [] };
	}

	if (policy === 'strict') {
		return {
			warnings: [],
			blockingIssues: issues.map((issue) => ({ ...issue, severity: 'error' as const })),
		};
	}

	return {
		warnings: issues.map((issue) => ({ ...issue, severity: 'warning' as const })),
		blockingIssues: [],
	};
}
