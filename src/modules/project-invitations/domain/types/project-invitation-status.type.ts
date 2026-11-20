export const projectInvitationStatuses = ['pending', 'accepted', 'revoked', 'expired'] as const;

export type ProjectInvitationStatus = (typeof projectInvitationStatuses)[number];
