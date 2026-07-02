export const projectRoles = ['owner', 'editor', 'viewer'] as const;

/**
 * Project roles are intentionally coarse in the first rewrite phase. Fine-grained permissions are
 * derived from these roles so storage can stay simple while the UI and API converge.
 */
export type ProjectRole = (typeof projectRoles)[number];
