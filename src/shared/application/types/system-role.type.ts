export const systemRoles = ['admin', 'member'] as const;

export type SystemRole = (typeof systemRoles)[number];
