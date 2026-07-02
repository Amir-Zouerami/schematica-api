import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

/**
 * Per-request metadata stored outside controllers so logging, filters, and future use-cases can
 * attach operational context without passing Express request objects inward.
 */
export interface RequestContext {
	readonly requestId: string;
	readonly method: string;
	readonly path: string;
	readonly remoteAddress?: string;
	readonly userAgent?: string;
	readonly startedAt: string;
	readonly actor?: AuthenticatedActor;
}
