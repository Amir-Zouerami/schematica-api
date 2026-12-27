import { Injectable } from '@nestjs/common';

import type { OpenApiStructuralValidator } from '@/modules/openapi-core/application/types/openapi-structural-validator.interface';
import type {
	OpenApiValidationIssue,
	OpenApiValidationReport,
} from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Structural validator for import previews. It checks only the minimum shape needed for Schematica to
 * work with the document; stricter style rules belong to the configurable linter policy layer.
 */
@Injectable()
export class BasicOpenApiStructuralValidatorService implements OpenApiStructuralValidator {
	validate(document: OpenApiJsonObject): OpenApiValidationReport {
		const issues: OpenApiValidationIssue[] = [];

		this.validateOpenApiVersion(document, issues);
		this.validateInfo(document.info, issues);
		this.validatePaths(document.paths, issues);

		return {
			valid: issues.every((issue) => issue.severity !== 'error'),
			issues,
		};
	}

	private validateOpenApiVersion(
		document: OpenApiJsonObject,
		issues: OpenApiValidationIssue[],
	): void {
		const value = document.openapi;
		if (typeof value !== 'string') {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_VERSION_MISSING',
				message:
					typeof document.swagger === 'string'
						? `This is a Swagger ${document.swagger} document. Schematica reads OpenAPI 3.0 and 3.1: convert it first, for example with swagger-converter.`
						: 'The document must contain an openapi version string, such as "openapi": "3.1.0".',
				path: '$.openapi',
			});
			return;
		}

		if (!['3.0.', '3.1.', '3.2.'].some((family) => value.startsWith(family))) {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_VERSION_UNSUPPORTED',
				message: `This document is OpenAPI ${value}, but Schematica reads only OpenAPI 3.0.x, 3.1.x and 3.2.x.`,
				path: '$.openapi',
			});
		}
	}

	private validateInfo(
		value: OpenApiJsonValue | undefined,
		issues: OpenApiValidationIssue[],
	): void {
		if (!isJsonObject(value)) {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_INFO_INVALID',
				message: 'The document must contain an info object.',
				path: '$.info',
			});
			return;
		}

		if (typeof value.title !== 'string' || value.title.trim().length === 0) {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_INFO_TITLE_MISSING',
				message: 'The info.title field is required.',
				path: '$.info.title',
			});
		}

		if (typeof value.version !== 'string' || value.version.trim().length === 0) {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_INFO_VERSION_MISSING',
				message: 'The info.version field is required.',
				path: '$.info.version',
			});
		}
	}

	private validatePaths(
		value: OpenApiJsonValue | undefined,
		issues: OpenApiValidationIssue[],
	): void {
		if (!isJsonObject(value)) {
			issues.push({
				severity: 'error',
				category: 'structure',
				code: 'OPENAPI_PATHS_INVALID',
				message: 'The document must contain a paths object.',
				path: '$.paths',
			});
			return;
		}

		if (Object.keys(value).length === 0) {
			issues.push({
				severity: 'info',
				category: 'style',
				code: 'OPENAPI_PATHS_EMPTY',
				message:
					'The document has no paths. It can be imported, but the viewer will be empty.',
				path: '$.paths',
			});
		}
	}
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
