import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';
import { createEntityId } from '@/shared/domain/entity-id';

import type { CommentAuthorState } from './types/comment-author-state.interface';
import type { CommentThreadState } from './types/comment-thread-state.interface';
import type { CommentThreadWriteInput } from './types/comment-thread-write.input';

import { CommentResource } from './comment-resource';

const maxBodyLength = 5000;

/**
 * Project comment aggregate. Resolution is modeled on the thread because the current product slice is
 * lightweight discussion, not a full nested conversation system.
 */
export class CommentThread {
	private constructor(private readonly state: CommentThreadState) {}

	static create(input: {
		readonly projectId: EntityId;
		readonly author: CommentAuthorState;
		readonly thread: CommentThreadWriteInput;
		readonly now: Date;
	}): CommentThread {
		const resource = CommentResource.create(input.thread).toState();
		return new CommentThread({
			id: createEntityId(),
			projectId: input.projectId,
			resource,
			author: normalizeAuthor(input.author),
			body: normalizeBody(input.thread.body),
			resolved: false,
			resolvedBy: null,
			resolvedAt: null,
			createdAt: input.now,
			updatedAt: input.now,
		});
	}

	static rehydrate(state: CommentThreadState): CommentThread {
		return new CommentThread({
			...state,
			resource: CommentResource.rehydrate(state.resource).toState(),
			author: normalizeAuthor(state.author),
			resolvedBy: state.resolvedBy === null ? null : normalizeAuthor(state.resolvedBy),
			createdAt: new Date(state.createdAt),
			updatedAt: new Date(state.updatedAt),
			resolvedAt: state.resolvedAt === null ? null : new Date(state.resolvedAt),
		});
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get resourceKey(): string {
		return this.state.resource.key;
	}

	get authorUserId(): EntityId {
		return this.state.author.userId;
	}

	edit(body: string, now: Date): CommentThread {
		return new CommentThread({ ...this.state, body: normalizeBody(body), updatedAt: now });
	}

	/** Points the thread at an operation's new location, keeping when it was last discussed. */
	retarget(location: { readonly path: string; readonly method: string }): CommentThread {
		const resource = CommentResource.create({ ...this.state.resource, ...location }).toState();
		return new CommentThread({ ...this.state, resource });
	}

	resolve(actor: CommentAuthorState, now: Date): CommentThread {
		return new CommentThread({
			...this.state,
			resolved: true,
			resolvedBy: normalizeAuthor(actor),
			resolvedAt: now,
			updatedAt: now,
		});
	}

	reopen(now: Date): CommentThread {
		return new CommentThread({
			...this.state,
			resolved: false,
			resolvedBy: null,
			resolvedAt: null,
			updatedAt: now,
		});
	}

	toState(): CommentThreadState {
		return {
			...this.state,
			resource: { ...this.state.resource },
			author: { ...this.state.author },
			resolvedBy: this.state.resolvedBy === null ? null : { ...this.state.resolvedBy },
			createdAt: new Date(this.state.createdAt),
			updatedAt: new Date(this.state.updatedAt),
			resolvedAt: this.state.resolvedAt === null ? null : new Date(this.state.resolvedAt),
		};
	}
}

function normalizeBody(value: string): string {
	const normalized = value.trim();
	if (normalized.length < 1 || normalized.length > maxBodyLength) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			`Comment body must be between 1 and ${maxBodyLength} characters.`,
		);
	}
	return normalized;
}

function normalizeAuthor(author: CommentAuthorState): CommentAuthorState {
	return {
		userId: author.userId,
		displayName:
			author.displayName.trim().length === 0 ? 'Unknown user' : author.displayName.trim(),
		email: normalizeEmail(author.email),
	};
}

function normalizeEmail(value: string | null): string | null {
	const normalized = value?.trim();
	return normalized === undefined || normalized.length === 0 ? null : normalized;
}
