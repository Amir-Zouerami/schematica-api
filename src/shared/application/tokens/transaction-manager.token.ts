/**
 * Dependency-injection token for the application transaction boundary. Feature modules should inject
 * this token when several repositories must be updated atomically.
 */
export const TRANSACTION_MANAGER = Symbol('TRANSACTION_MANAGER');
