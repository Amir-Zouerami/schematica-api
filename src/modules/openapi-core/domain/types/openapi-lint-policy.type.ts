export const openApiLintPolicies = ['off', 'warn', 'strict'] as const;

export type OpenApiLintPolicy = (typeof openApiLintPolicies)[number];

/** Shared API documentation for the policy values, so every endpoint that accepts one explains it. */
export const openApiLintPolicyDescription =
	'off: hide rule findings. warn: report every finding and reject only unusable documents. strict: also reject documents that violate the OpenAPI specification. Documentation-style findings never block in any mode.';
