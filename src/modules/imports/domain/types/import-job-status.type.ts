/**
 * Import jobs are intentionally staged. Previewed jobs can be inspected by the user before any
 * project state changes, while applied jobs become immutable audit records for later diagnostics.
 */
export const importJobStatuses = ['previewed', 'applied'] as const;

export type ImportJobStatus = (typeof importJobStatuses)[number];
