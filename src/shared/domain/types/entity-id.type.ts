/**
 * Branded string used for persisted entity identifiers. The brand prevents accidental mixing of
 * raw user input with IDs that have already passed application-level validation.
 */
export type EntityId = string & { readonly __brand: 'EntityId' };
