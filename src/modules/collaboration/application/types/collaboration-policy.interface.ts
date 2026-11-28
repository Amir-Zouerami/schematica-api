/** How long locks and presence last without being renewed. */
export interface CollaborationPolicy {
	readonly presenceTtlSeconds: number;
	readonly lockTtlSeconds: number;
	readonly websocketEnabled: boolean;
	readonly websocketPath: string;
}
