/**
 * Repository token for project membership persistence. Kept in application layer so feature modules
 * depend on a port rather than an in-memory or database implementation.
 */
export const PROJECT_MEMBERSHIP_REPOSITORY = Symbol('PROJECT_MEMBERSHIP_REPOSITORY');
