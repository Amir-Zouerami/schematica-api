import { describe, expect, it } from 'vitest';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import {
	maxReportedOpenApiFindings,
	SpectralOpenApiLinterService,
} from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';

function documentWithBareOperations(
	count: number,
	extraPaths: OpenApiJsonObject = {},
): OpenApiJsonObject {
	const paths: Record<string, OpenApiJsonObject> = {};
	for (let index = 0; index < count; index += 1) {
		paths[`/items${String(index)}`] = {
			get: { responses: { '200': { description: 'ok' } } },
		};
	}
	return {
		openapi: '3.0.3',
		info: { title: 'T', version: '1' },
		paths: { ...paths, ...extraPaths },
	};
}

/** Large specifications can produce thousands of style findings; reports must stay bounded. */
describe('OpenAPI finding limit', () => {
	it('keeps every finding when under the limit', async () => {
		const issues = await new SpectralOpenApiLinterService().lint(documentWithBareOperations(5));

		expect(issues.length).toBeGreaterThan(0);
		expect(issues.some((issue) => issue.code === 'OPENAPI_FINDINGS_TRUNCATED')).toBe(false);
	});

	it('caps the report and states how many findings were omitted', async () => {
		const issues = await new SpectralOpenApiLinterService().lint(
			documentWithBareOperations(maxReportedOpenApiFindings),
		);

		expect(issues).toHaveLength(maxReportedOpenApiFindings + 1);
		const notice = issues.at(-1);
		expect(notice).toMatchObject({
			code: 'OPENAPI_FINDINGS_TRUNCATED',
			severity: 'info',
			category: 'style',
			path: '$',
		});
		expect(notice?.message).toMatch(/\d+ more findings were omitted/);
	});

	it('never drops a spec violation in favour of style advice', async () => {
		const violation: OpenApiJsonObject = {
			'/users/{id}': { get: { responses: { '200': { description: 'ok' } } } },
		};

		const issues = await new SpectralOpenApiLinterService().lint(
			documentWithBareOperations(maxReportedOpenApiFindings, violation),
		);

		expect(issues.some((issue) => issue.code === 'path-params')).toBe(true);
	});
});
