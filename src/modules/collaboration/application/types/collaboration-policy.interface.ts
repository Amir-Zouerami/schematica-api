/** Runtime TTL policy for ephemeral collaboration state. */
export interface CollaborationPolicy {
	readonly presenceTtlSeconds: number;
	readonly lockTtlSeconds: number;
	readonly websocketEnabled: boolean;
	readonly websocketPath: string;
}
