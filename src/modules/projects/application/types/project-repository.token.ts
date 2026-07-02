/**
 * Injection token for the project repository port. The provider is bound inside infrastructure, not
 * imported directly by application use-cases.
 */
export const PROJECT_REPOSITORY = Symbol('PROJECT_REPOSITORY');
