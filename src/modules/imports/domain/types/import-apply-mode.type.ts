/**
 * Import apply behavior. Replace is destructive and makes the staged document current as-is. Merge is
 * additive/overwriting and preserves current paths/components that are not present in the import.
 */
export type ImportApplyMode = 'replace' | 'merge';
