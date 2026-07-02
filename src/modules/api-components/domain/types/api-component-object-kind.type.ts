export const apiComponentObjectKinds = [
	'parameters',
	'headers',
	'request-bodies',
	'responses',
	'links',
	'callbacks',
	'path-items',
] as const;

/** Route-level reusable OpenAPI component object families editable outside schemas/examples/security. */
export type ApiComponentObjectKind = (typeof apiComponentObjectKinds)[number];

export type ApiComponentObjectSectionKey =
	| 'parameters'
	| 'headers'
	| 'requestBodies'
	| 'responses'
	| 'links'
	| 'callbacks'
	| 'pathItems';

export interface ApiComponentObjectKindDefinition {
	readonly kind: ApiComponentObjectKind;
	readonly sectionKey: ApiComponentObjectSectionKey;
	readonly label: string;
}
