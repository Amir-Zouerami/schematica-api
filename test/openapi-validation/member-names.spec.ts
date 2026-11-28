import { describe, expect, it } from 'vitest';

import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';

/** The rule engine calls `hasOwnProperty` on the document, so a member of that name broke it. */
describe('checking a document with a member named hasOwnProperty', () => {
	it('runs every check and reports places by their real names', async () => {
		const issues = await new SpectralOpenApiLinterService().lint({
			openapi: '3.0.3',
			info: { title: 'T', version: '1' },
			paths: {
				'/hasOwnProperty': {
					get: {
						responses: {
							'200': {
								description: 'ok',
								content: {
									'application/json': {
										schema: { $ref: '#/components/schemas/hasOwnProperty' },
										example: { hasOwnProperty: 'yes' },
									},
								},
							},
						},
					},
				},
			},
			components: {
				schemas: {
					hasOwnProperty: {
						type: 'object',
						required: ['hasOwnProperty'],
						properties: { hasOwnProperty: { type: 'string' } },
					},
				},
			},
		});
		const codes = issues.map((issue) => issue.code);

		expect(codes).not.toContain('OPENAPI_LINT_UNAVAILABLE');
		expect(codes).not.toContain('invalid-ref');
		expect(codes).toContain('operation-operationId');
		expect(issues.find((issue) => issue.code === 'operation-operationId')?.path).toBe(
			'$.paths."/hasOwnProperty".get',
		);
	});
});
