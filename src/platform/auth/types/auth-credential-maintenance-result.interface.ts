/** Result of pruning inactive bearer credentials from production persistence. */
export interface AuthCredentialMaintenanceResult {
	readonly deletedCount: number;
	readonly sessionsDeletedCount: number;
	readonly apiTokensDeletedCount: number;
}
