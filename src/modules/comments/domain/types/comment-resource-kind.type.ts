/** Project resources that can own comment threads. */
export type CommentResourceKind =
	| 'project'
	| 'api_document'
	| 'api_metadata'
	| 'api_operation'
	| 'api_request'
	| 'api_response'
	| 'api_response_example'
	| 'api_component_schema'
	| 'api_environment';

export const commentResourceKinds = [
	'project',
	'api_document',
	'api_metadata',
	'api_operation',
	'api_request',
	'api_response',
	'api_response_example',
	'api_component_schema',
	'api_environment',
] as const satisfies readonly CommentResourceKind[];
