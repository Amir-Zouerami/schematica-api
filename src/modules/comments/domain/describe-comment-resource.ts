import type { CommentResourceKind } from './types/comment-resource-kind.type';
import type { CommentResourceState } from './types/comment-resource-state.interface';

const kinds: Record<CommentResourceKind, string> = {
	project: 'the project',
	api_document: 'the API document',
	api_metadata: 'the API information',
	api_operation: 'a request',
	api_request: 'a request body',
	api_response: 'a response',
	api_response_example: 'a response example',
	api_component_schema: 'a schema',
	api_environment: 'an environment',
};

/** What a note is about, in words a reader of the changelog knows. */
export function describeCommentResource(resource: CommentResourceState): string {
	if (resource.method !== null && resource.path !== null) {
		return `${resource.method.toUpperCase()} ${resource.path}`;
	}
	return resource.label ?? resource.name ?? kinds[resource.kind];
}
