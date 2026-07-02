/** Reusable OpenAPI component section names supported by import diff and selective apply. */
export type ImportComponentSectionName =
	| 'schemas'
	| 'responses'
	| 'parameters'
	| 'examples'
	| 'requestBodies'
	| 'headers'
	| 'securitySchemes'
	| 'links'
	| 'callbacks'
	| 'pathItems';
