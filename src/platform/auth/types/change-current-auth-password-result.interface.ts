export interface ChangeCurrentAuthPasswordResult {
	readonly sessionsRevoked: number;
	readonly apiTokensRevoked: number;
}
