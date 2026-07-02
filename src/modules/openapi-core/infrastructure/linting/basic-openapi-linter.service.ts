import { Injectable } from '@nestjs/common';

import type { OpenApiLinter } from '@/modules/openapi-core/application/types/openapi-linter.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

const httpMethods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);

/**
 * Lightweight style linter used before a heavier Spectral-compatible rules engine is introduced.
 * Findings from this service are never structural truth; they are documentation-quality signals that
 * policy can suppress, warn about, or block on in strict installations.
 */
@Injectable()
export class BasicOpenApiLinterService implements OpenApiLinter {
	lint(document: OpenApiJsonObject): readonly OpenApiValidationIssue[] {
		const issues: OpenApiValidationIssue[] = [];
		const paths = readObject(document.paths);

		if (Object.keys(paths).length === 0) {
			issues.push({
				severity: 'warning',
				code: 'OPENAPI_PATHS_EMPTY',
				message:
					'The document has no paths. It can be imported, but the viewer will be empty.',
				path: '$.paths',
			});
		}

		this.lintOperations(paths, issues);
		return issues;
	}

	private lintOperations(paths: OpenApiJsonObject, issues: OpenApiValidationIssue[]): void {
		for (const [pathName, pathItem] of Object.entries(paths)) {
			const pathObject = readObject(pathItem);

			for (const [method, operation] of Object.entries(pathObject)) {
				if (!httpMethods.has(method.toLowerCase())) continue;
				this.lintOperation(
					`$.paths.${toJsonPathSegment(pathName)}.${method}`,
					operation,
					issues,
				);
			}
		}
	}

	private lintOperation(
		path: string,
		operationValue: OpenApiJsonValue | undefined,
		issues: OpenApiValidationIssue[],
	): void {
		const operation = readObject(operationValue);
		const summary = readString(operation.summary);
		const description = readString(operation.description);
		const responses = readObject(operation.responses);

		if (summary === undefined && description === undefined) {
			issues.push({
				severity: 'warning',
				code: 'OPENAPI_OPERATION_DESCRIPTION_MISSING',
				message: 'Operation has neither summary nor description.',
				path,
			});
		}

		if (Object.keys(responses).length === 0) {
			issues.push({
				severity: 'warning',
				code: 'OPENAPI_OPERATION_RESPONSES_EMPTY',
				message: 'Operation has no response definitions.',
				path: `${path}.responses`,
			});
		}
	}
}

function isOpenApiJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	if (!isOpenApiJsonObject(value)) return {};
	return value;
}

function readString(value: OpenApiJsonValue | undefined): string | undefined {
	return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function toJsonPathSegment(value: string): string {
	return JSON.stringify(value);
}
