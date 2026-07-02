import type { CollaborationResourceKind } from './collaboration-resource-kind.type';

/**
 * Stable, UI-readable identity for a collaborative editing resource. It is deliberately OpenAPI
 * aware so locks can target an operation path/method or a response example without relying on route
 * URLs that may change later.
 */
export interface CollaborationResourceState {
	readonly kind: CollaborationResourceKind;
	readonly key: string;
	readonly label: string | null;
	readonly path: string | null;
	readonly method: string | null;
	readonly statusCode: string | null;
	readonly mediaType: string | null;
	readonly name: string | null;
}
