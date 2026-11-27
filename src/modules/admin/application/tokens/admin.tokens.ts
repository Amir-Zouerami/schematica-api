/** Repository token for local state backup and restore operations. */
export const ACCOUNT_ADMINISTRATION = Symbol('ACCOUNT_ADMINISTRATION');
export const PLATFORM_DIAGNOSTICS_PROVIDER = Symbol('PLATFORM_DIAGNOSTICS_PROVIDER');
export const LOCAL_STATE_SNAPSHOT_REPOSITORY = Symbol('LOCAL_STATE_SNAPSHOT_REPOSITORY');

/** Repository token for durable local state backup files. */
export const LOCAL_STATE_BACKUP_REPOSITORY = Symbol('LOCAL_STATE_BACKUP_REPOSITORY');

/** Repository token for local state integrity and compaction operations. */
export const LOCAL_STATE_MAINTENANCE_REPOSITORY = Symbol('LOCAL_STATE_MAINTENANCE_REPOSITORY');
