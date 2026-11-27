/** A guest may use what they are given but cannot create projects. */
export const systemRoles = ['admin', 'member', 'guest'] as const;

export type SystemRole = (typeof systemRoles)[number];
