export const openApiLintPolicies = ['off', 'warn', 'strict'] as const;

export type OpenApiLintPolicy = (typeof openApiLintPolicies)[number];
