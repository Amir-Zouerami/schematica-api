import type { Server } from 'node:http';

import { createServer } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';

let server: Server | undefined;

afterEach(() => {
	server?.close();
	server = undefined;
});

function documentReferencing(ref: string): OpenApiJsonObject {
	return {
		openapi: '3.0.3',
		info: { title: 'T', version: '1' },
		paths: {
			'/a': {
				get: {
					responses: {
						'200': {
							description: 'ok',
							content: { 'application/json': { schema: { $ref: ref } } },
						},
					},
				},
			},
		},
	};
}

async function listenOnLoopback(): Promise<{ readonly port: number; readonly requests: string[] }> {
	const requests: string[] = [];
	const listening = createServer((request, response) => {
		requests.push(request.url ?? '');
		response.setHeader('content-type', 'application/json');
		response.end('{"type":"string"}');
	});
	server = listening;
	await new Promise<void>((resolveListening) =>
		listening.listen(0, '127.0.0.1', resolveListening),
	);
	const address = listening.address();
	if (address === null || typeof address === 'string') {
		throw new Error('Test server did not bind to a TCP port.');
	}
	return { port: address.port, requests };
}

/**
 * Imported documents are untrusted input. Resolving a `$ref` must never make the server open network
 * connections or read files on behalf of the uploader.
 */
describe('external reference isolation', () => {
	it('never performs an HTTP request for a remote $ref', async () => {
		const { port, requests } = await listenOnLoopback();

		const issues = await new SpectralOpenApiLinterService().lint(
			documentReferencing(`http://127.0.0.1:${String(port)}/internal-secret`),
		);

		expect(requests).toEqual([]);
		expect(issues.some((issue) => issue.code === 'invalid-ref')).toBe(true);
	});

	it.each(['file:///etc/hostname', '/etc/hostname', '../../../../etc/hostname'])(
		'does not read the local file system for $ref %s',
		async (ref) => {
			const issues = await new SpectralOpenApiLinterService().lint(documentReferencing(ref));

			const refIssue = issues.find((issue) => issue.code === 'invalid-ref');
			expect(refIssue?.message).toMatch(/external references are not supported/i);
		},
	);

	it('still resolves references inside the document', async () => {
		const document = documentReferencing('#/components/schemas/Name');
		const issues = await new SpectralOpenApiLinterService().lint({
			...document,
			components: { schemas: { Name: { type: 'string' } } },
		});

		expect(issues.some((issue) => issue.code === 'invalid-ref')).toBe(false);
	});
});
