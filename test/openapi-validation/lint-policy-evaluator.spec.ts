import { describe, expect, it } from 'vitest';

import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { EnvService } from '@/platform/config/env.service';

import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';

const specIssue: OpenApiValidationIssue = {
	severity: 'warning',
	category: 'spec',
	code: 'path-params',
	message: 'Path parameter is not defined.',
	path: '$.paths',
};

const styleIssue: OpenApiValidationIssue = {
	severity: 'info',
	category: 'style',
	code: 'operation-description',
	message: 'Operation description is missing.',
	path: '$.paths',
};

function createEvaluator(
	defaultPolicy: 'off' | 'warn' | 'strict',
): EnvOpenApiLintPolicyEvaluatorService {
	return new EnvOpenApiLintPolicyEvaluatorService({
		validationPolicy: defaultPolicy,
	} as Pick<EnvService, 'validationPolicy'> as EnvService);
}

/** The policy, not the rule engine, decides what blocks; style advice must never block. */
describe('EnvOpenApiLintPolicyEvaluatorService', () => {
	const issues = [specIssue, styleIssue];

	it('reports nothing when the policy is off', () => {
		expect(createEvaluator('warn').evaluate({ issues, policy: 'off' })).toEqual({
			warnings: [],
			blockingIssues: [],
		});
	});

	it('reports every finding without blocking when the policy is warn', () => {
		expect(createEvaluator('off').evaluate({ issues, policy: 'warn' })).toEqual({
			warnings: issues,
			blockingIssues: [],
		});
	});

	it('blocks only spec violations when the policy is strict', () => {
		const result = createEvaluator('warn').evaluate({ issues, policy: 'strict' });

		expect(result.blockingIssues).toEqual([{ ...specIssue, severity: 'error' }]);
		expect(result.warnings).toEqual([styleIssue]);
	});

	it('falls back to the installation default when no policy is given', () => {
		expect(createEvaluator('strict').evaluate({ issues }).blockingIssues).toHaveLength(1);
		expect(createEvaluator('warn').evaluate({ issues }).blockingIssues).toHaveLength(0);
	});
});
