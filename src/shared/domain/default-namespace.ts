import type { EntityId } from './types/entity-id.type';

/**
 * The namespace that always exists. Projects from before namespaces live in it, and so do the sample
 * projects a new account starts with. It can be renamed but not deleted.
 */
export const defaultNamespaceId = '00000000-0000-4000-8000-000000000001' as EntityId;
