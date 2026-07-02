import { BadRequestException } from '@nestjs/common';

import type { ApiDocsComponentKind } from '@/modules/api-docs/domain/types/api-docs-component-state.interface';

const componentKindByRouteValue: Record<string, ApiDocsComponentKind> = {
	schemas: 'schemas',
	responses: 'responses',
	parameters: 'parameters',
	examples: 'examples',
	'request-bodies': 'requestBodies',
	headers: 'headers',
	'security-schemes': 'securitySchemes',
	links: 'links',
	callbacks: 'callbacks',
	'path-items': 'pathItems',
};

/** Parses URL-friendly component-kind route params into canonical OpenAPI component section names. */
export function parseApiDocsComponentKind(value: string): ApiDocsComponentKind {
	const kind = componentKindByRouteValue[value];
	if (kind === undefined) {
		throw new BadRequestException({
			code: 'UNSUPPORTED_COMPONENT_KIND',
			message: `Unsupported component kind: ${value}`,
			supportedKinds: Object.keys(componentKindByRouteValue),
		});
	}

	return kind;
}
