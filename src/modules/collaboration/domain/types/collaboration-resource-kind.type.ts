/** Resource families that can participate in project collaboration state. */
export const collaborationResourceKinds = [
	'api_document',
	'api_operation',
	'api_response',
	'api_component_schema',
	'api_metadata',
	'api_environment',
	'project',
] as const;

export type CollaborationResourceKind = (typeof collaborationResourceKinds)[number];
