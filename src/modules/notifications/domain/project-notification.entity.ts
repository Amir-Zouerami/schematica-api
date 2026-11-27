import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CommentResource } from '@/modules/comments/domain/comment-resource';
import { ApplicationError } from '@/shared/application/application-error';
import { createEntityId } from '@/shared/domain/entity-id';

import type { NotificationActorState } from './types/notification-actor-state.interface';
import type { ProjectNotificationCreateInput } from './types/project-notification-create.input';
import type { ProjectNotificationState } from './types/project-notification-state.interface';

const maximumTitleLength = 160;
const maximumBodyLength = 1_000;

/**
 * Project member notification aggregate. Notifications are recipient-specific because read state is
 * personal, while the subject still points at stable project resources for frontend deep links.
 */
export class ProjectNotification {
	private constructor(private readonly state: ProjectNotificationState) {}

	static create(input: ProjectNotificationCreateInput): ProjectNotification {
		return new ProjectNotification({
			id: createEntityId(),
			projectId: input.projectId,
			recipientUserId: input.recipientUserId,
			kind: input.kind,
			actor: normalizeActor(input.actor),
			subject: {
				type: input.subject.type,
				id: input.subject.id,
				resource: CommentResource.rehydrate(input.subject.resource).toState(),
			},
			title: normalizeText(input.title, 'Notification title', maximumTitleLength),
			body: normalizeText(input.body, 'Notification body', maximumBodyLength),
			readAt: null,
			createdAt: input.now,
			updatedAt: input.now,
		});
	}

	static rehydrate(state: ProjectNotificationState): ProjectNotification {
		return new ProjectNotification({
			...state,
			actor: normalizeActor(state.actor),
			subject: {
				type: state.subject.type,
				id: state.subject.id,
				resource: CommentResource.rehydrate(state.subject.resource).toState(),
			},
			title: normalizeText(state.title, 'Notification title', maximumTitleLength),
			body: normalizeText(state.body, 'Notification body', maximumBodyLength),
			readAt: state.readAt === null ? null : new Date(state.readAt),
			createdAt: new Date(state.createdAt),
			updatedAt: new Date(state.updatedAt),
		});
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get recipientUserId(): EntityId {
		return this.state.recipientUserId;
	}

	markRead(now: Date): ProjectNotification {
		if (this.state.readAt !== null) return this;

		return new ProjectNotification({
			...this.state,
			readAt: now,
			updatedAt: now,
		});
	}

	markUnread(now: Date): ProjectNotification {
		if (this.state.readAt === null) return this;

		return new ProjectNotification({
			...this.state,
			readAt: null,
			updatedAt: now,
		});
	}

	toState(): ProjectNotificationState {
		return {
			...this.state,
			actor: { ...this.state.actor },
			subject: {
				type: this.state.subject.type,
				id: this.state.subject.id,
				resource: { ...this.state.subject.resource },
			},
			readAt: this.state.readAt === null ? null : new Date(this.state.readAt),
			createdAt: new Date(this.state.createdAt),
			updatedAt: new Date(this.state.updatedAt),
		};
	}
}

function normalizeActor(actor: NotificationActorState): NotificationActorState {
	return {
		userId: actor.userId,
		displayName:
			actor.displayName.trim().length === 0 ? 'Unknown user' : actor.displayName.trim(),
		email: normalizeEmail(actor.email),
	};
}

function normalizeEmail(value: string | null): string | null {
	const normalized = value?.trim();
	return normalized === undefined || normalized.length === 0 ? null : normalized;
}

function normalizeText(value: string, label: string, maximumLength: number): string {
	const normalized = value.trim();
	if (normalized.length < 1 || normalized.length > maximumLength) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			`${label} must be between 1 and ${maximumLength} characters.`,
		);
	}
	return normalized;
}
