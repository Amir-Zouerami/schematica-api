import type { ISpectralDiagnostic, RulesetDefinition } from '@stoplight/spectral-core';

import { Injectable } from '@nestjs/common';
import { Spectral } from '@stoplight/spectral-core';
import { oas } from '@stoplight/spectral-rulesets';

import type { OpenApiLinter } from '@/modules/openapi-core/application/types/openapi-linter.interface';
import type { OpenApiValidationIssue } from '@/modules/openapi-core/application/types/openapi-validation-report.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { forLinting } from './lintable-document';
import { createLocalOnlyReferenceResolver } from './local-only-reference-resolver';
import { categorizeRule, severityForRule } from './spectral-rule-categories';

/**
 * Upper bound on findings returned for one document. Import jobs persist their findings and API
 * responses carry them, and a large specification can otherwise yield thousands of style notes.
 */
export const maxReportedOpenApiFindings = 500;

/**
 * Runs the standard OpenAPI ruleset against the document as parsed. The engine resolves in-document
 * `$ref`s itself, so circular references need no dereferencing pass, and external references are
 * refused. The engine's own severities are discarded: Schematica classifies each rule by what it
 * means for the document, and the lint policy decides what blocks.
 */
@Injectable()
export class SpectralOpenApiLinterService implements OpenApiLinter {
	private readonly spectral = createSpectral();

	async lint(document: OpenApiJsonObject): Promise<readonly OpenApiValidationIssue[]> {
		try {
			const lintable = forLinting(document);
			const diagnostics = await this.spectral.run(withStandIns(lintable.document));
			return limitFindings(
				diagnostics.map((diagnostic) => {
					const issue = realNames(toIssue(diagnostic));
					return { ...issue, path: lintable.respell(issue.path) };
				}),
			);
		} catch {
			// Should the engine fail on some other valid document, saving it must still work.
			return [lintUnavailable];
		}
	}
}

/**
 * The engine calls `hasOwnProperty` on the objects it walks, so a member of that name (a perfectly
 * good field name) breaks it. It checks a copy spelled with a look-alike, and findings are spelled
 * back.
 */
const engineMemberName = 'hasOwnProperty';
const standIn = 'has\u00D8wnProperty';

function withStandIns(document: OpenApiJsonObject): OpenApiJsonObject {
	const text = JSON.stringify(document);
	return text.includes(engineMemberName)
		? (JSON.parse(text.replaceAll(engineMemberName, standIn)) as OpenApiJsonObject)
		: document;
}

function realNames(issue: OpenApiValidationIssue): OpenApiValidationIssue {
	const restore = (text: string): string => text.replaceAll(standIn, engineMemberName);
	return { ...issue, message: restore(issue.message), path: restore(issue.path) };
}

const lintUnavailable: OpenApiValidationIssue = {
	severity: 'warning',
	category: 'style',
	code: 'OPENAPI_LINT_UNAVAILABLE',
	message: 'The style and rule checks could not run on this document.',
	path: '$',
};

/** Keeps spec violations ahead of style advice so truncation can never hide something that blocks. */
function limitFindings(
	issues: readonly OpenApiValidationIssue[],
): readonly OpenApiValidationIssue[] {
	if (issues.length <= maxReportedOpenApiFindings) return issues;

	const specFirst = [
		...issues.filter((issue) => issue.category === 'spec'),
		...issues.filter((issue) => issue.category !== 'spec'),
	];
	const omittedCount = specFirst.length - maxReportedOpenApiFindings;

	return [
		...specFirst.slice(0, maxReportedOpenApiFindings),
		{
			severity: 'info',
			category: 'style',
			code: 'OPENAPI_FINDINGS_TRUNCATED',
			message: `${String(omittedCount)} more findings were omitted from this report.`,
			path: '$',
		},
	];
}

function createSpectral(): Spectral {
	const spectral = new Spectral({ resolver: createLocalOnlyReferenceResolver() });
	// The engine's published typings declare `oas` as a shape its own `RulesetDefinition` rejects.
	spectral.setRuleset({ extends: [oas as RulesetDefinition] });
	return spectral;
}

function toIssue(diagnostic: ISpectralDiagnostic): OpenApiValidationIssue {
	const code = String(diagnostic.code);
	return {
		severity: severityForRule(code),
		category: categorizeRule(code),
		code,
		message: diagnostic.message,
		path: toJsonPath(diagnostic.path),
	};
}

const plainJsonPathKey = /^[A-Za-z_][A-Za-z0-9_]*$/;

function toJsonPath(segments: readonly (string | number)[]): string {
	return segments.reduce<string>((path, segment) => {
		if (typeof segment === 'number') return `${path}[${String(segment)}]`;
		return plainJsonPathKey.test(segment)
			? `${path}.${segment}`
			: `${path}.${JSON.stringify(segment)}`;
	}, '$');
}
