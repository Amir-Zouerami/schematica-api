import { describe, expect, it } from 'vitest';

import type {
	OpenApiLintPolicyEvaluationInput,
	OpenApiLintPolicyEvaluator,
	OpenApiLintPolicyResult,
} from '@/modules/openapi-core/application/types/openapi-lint-policy-evaluator.interface';
import type { OpenApiLinter } from '@/modules/openapi-core/application/types/openapi-linter.interface';
import type { OpenApiNormalizer } from '@/modules/openapi-core/application/types/openapi-normalizer.interface';
import type { OpenApiStructuralValidator } from '@/modules/openapi-core/application/types/openapi-structural-validator.interface';
import type {
	OpenApiValidationIssue,
	OpenApiValidationReport,
} from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';
import type { EnvService } from '@/platform/config/env.service';

import { ValidateOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/validate-openapi-document.use-case';

import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';

const lintIssue: OpenApiValidationIssue = {
	severity: 'warning',
	category: 'spec',
	code: 'OPENAPI_OPERATION_DESCRIPTION_MISSING',
	message: 'Operation has neither summary nor description.',
	path: '$.paths."/users".post',
};

/** Saved-document validation should report strict lint blockers without throwing out the editor panel. */
describe('ValidateOpenApiDocumentUseCase', () => {
	it('returns blocking lint findings in strict mode without throwing', async () => {
		const useCase = new ValidateOpenApiDocumentUseCase(
			new PassthroughNormalizer(),
			new ValidStructuralValidator(),
			new StaticLinter([lintIssue]),
			new StaticPolicyEvaluator(),
			{ validationPolicy: 'warn' } as Pick<EnvService, 'validationPolicy'> as EnvService,
		);

		const result = await useCase.execute({
			document: createOpenApiDocumentFixture(),
			lintPolicy: 'strict',
		});

		expect(result.valid).toBe(false);
		expect(result.lintPolicy).toBe('strict');
		expect(result.issueCounts.lintBlocking).toBe(1);
		expect(result.issues.lintBlocking[0]?.code).toBe(lintIssue.code);
	});
});

class PassthroughNormalizer implements OpenApiNormalizer {
	normalize(document: OpenApiJsonObject): OpenApiJsonObject {
		return document;
	}
}

class ValidStructuralValidator implements OpenApiStructuralValidator {
	validate(): OpenApiValidationReport {
		return { valid: true, issues: [] };
	}
}

class StaticLinter implements OpenApiLinter {
	constructor(private readonly issues: readonly OpenApiValidationIssue[]) {}

	lint(): Promise<readonly OpenApiValidationIssue[]> {
		return Promise.resolve(this.issues);
	}
}

class StaticPolicyEvaluator implements OpenApiLintPolicyEvaluator {
	evaluate(input: OpenApiLintPolicyEvaluationInput): OpenApiLintPolicyResult {
		const policy: OpenApiLintPolicy = input.policy ?? 'warn';
		if (policy === 'off') return { warnings: [], blockingIssues: [] };
		if (policy === 'strict') {
			return {
				warnings: [],
				blockingIssues: input.issues.map((issue) => ({ ...issue, severity: 'error' })),
			};
		}
		return { warnings: input.issues, blockingIssues: [] };
	}
}
