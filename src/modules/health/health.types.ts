export interface HealthResponse {
	readonly status: 'ok';
	readonly service: string;
	readonly version: string;
	readonly timestamp: string;
	readonly startedAt: string;
	readonly uptimeSeconds: number;
}
