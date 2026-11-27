import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type {
	CurlBasicAuthState,
	CurlHeaderState,
	CurlParseWarning,
} from '../types/curl-command-state.interface';
import type { GeneratedAuthState } from '../types/generated-auth-state.interface';

const authorizationHeader = 'authorization';

/**
 * Converts detected cURL authentication into OpenAPI security requirements without copying secrets.
 * Credential-bearing headers are intentionally omitted from parameter examples because import preview
 * artifacts are often committed to Git or shared with teams.
 */
export function buildCurlAuthSecurity(
	headers: readonly CurlHeaderState[],
	basicAuth: CurlBasicAuthState | undefined,
): GeneratedAuthState {
	const securitySchemes: Record<string, OpenApiJsonObject> = {};
	const operationSecurity: OpenApiJsonObject[] = [];
	const warnings: CurlParseWarning[] = [];
	const authorization = findHeader(headers, authorizationHeader)?.value.trim();

	if (basicAuth !== undefined) {
		securitySchemes.basicAuth = { type: 'http', scheme: 'basic' };
		operationSecurity.push({ basicAuth: [] });
	}

	if (authorization !== undefined && authorization.length > 0) {
		const authKind = authorization.split(/\s+/u)[0]?.toLowerCase();

		if (authKind === 'bearer') {
			securitySchemes.bearerAuth = { type: 'http', scheme: 'bearer' };
			operationSecurity.push({ bearerAuth: [] });
			warnings.push(secretHeaderWarning('Bearer authorization was detected'));
		} else if (authKind === 'basic') {
			securitySchemes.basicAuth = { type: 'http', scheme: 'basic' };
			if (!operationSecurity.some((item) => Object.hasOwn(item, 'basicAuth'))) {
				operationSecurity.push({ basicAuth: [] });
			}
			warnings.push(secretHeaderWarning('Basic authorization was detected'));
		} else {
			warnings.push(secretHeaderWarning('An Authorization header was detected'));
		}
	}

	return { securitySchemes, operationSecurity, warnings };
}

export function isCredentialHeader(name: string): boolean {
	return name.toLowerCase() === authorizationHeader;
}

function findHeader(
	headers: readonly CurlHeaderState[],
	name: string,
): CurlHeaderState | undefined {
	return headers.find((header) => header.name.toLowerCase() === name);
}

function secretHeaderWarning(prefix: string): CurlParseWarning {
	return {
		code: 'CURL_AUTH_HEADER_OMITTED',
		message: `${prefix}, but credential values are not copied into the OpenAPI document.`,
	};
}
