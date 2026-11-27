/**
 * Repository token for project membership persistence. Kept in application layer so feature modules
 * depend on a port rather than an in-memory or database implementation.
 */
export const PROJECT_MEMBERSHIP_REPOSITORY = Symbol('PROJECT_MEMBERSHIP_REPOSITORY');

/** Token for the port that resolves member user ids to profiles. */
export const MEMBER_DIRECTORY = Symbol('MEMBER_DIRECTORY');

export const PROJECT_AUTHORIZER = Symbol('PROJECT_AUTHORIZER');

export const PROJECT_OWNER_GRANTER = Symbol('PROJECT_OWNER_GRANTER');
export const PROJECT_GRANT_REPOSITORY = Symbol('PROJECT_GRANT_REPOSITORY');
export const PROJECT_ROLE_RESOLVER = Symbol('PROJECT_ROLE_RESOLVER');
export const PROJECT_AUDIENCE = Symbol('PROJECT_AUDIENCE');
