import { z } from 'zod';

import type { CollaborationLockState } from '@/modules/collaboration/domain/types/collaboration-lock-state.interface';
import type { CollaborationPresenceState } from '@/modules/collaboration/domain/types/collaboration-presence-state.interface';

import { collaborationResourceKinds } from '@/modules/collaboration/domain/types/collaboration-resource-kind.type';
import { parseEntityId } from '@/shared/domain/entity-id';

const entityId = z.string().transform(parseEntityId);
const date = z.string().transform((value) => new Date(value));

const actor = z.object({
	userId: entityId,
	displayName: z.string(),
	email: z.string().nullable(),
});

const resource = z.object({
	kind: z.enum(collaborationResourceKinds),
	key: z.string(),
	label: z.string().nullable(),
	path: z.string().nullable(),
	method: z.string().nullable(),
	statusCode: z.string().nullable(),
	mediaType: z.string().nullable(),
	name: z.string().nullable(),
});

export const storedLockSchema: z.ZodType<CollaborationLockState> = z.object({
	id: entityId,
	projectId: entityId,
	resource,
	owner: actor,
	reason: z.string().nullable(),
	clientId: z.string().nullable(),
	createdAt: date,
	renewedAt: date,
	expiresAt: date,
});

export const storedPresenceSchema: z.ZodType<CollaborationPresenceState> = z.object({
	id: entityId,
	projectId: entityId,
	actor,
	status: z.enum(['viewing', 'editing', 'idle']),
	resource: resource.nullable(),
	clientId: z.string().nullable(),
	connectionId: z.string().nullable(),
	lastSeenAt: date,
	expiresAt: date,
});
