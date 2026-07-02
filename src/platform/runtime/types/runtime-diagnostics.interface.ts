/**
 * Runtime diagnostics intentionally expose operational process metadata only. They avoid environment
 * values and command-line arguments because those can contain secrets in self-hosted installations.
 */
export interface RuntimeDiagnostics {
	readonly javascriptRuntime: 'node' | 'bun';
	readonly nodeVersion: string;
	readonly platform: NodeJS.Platform;
	readonly architecture: NodeJS.Architecture;
	readonly processId: number;
	readonly startedAt: string;
	readonly uptimeSeconds: number;
	readonly workingDirectory: string;
	readonly memory: {
		readonly rssBytes: number;
		readonly heapTotalBytes: number;
		readonly heapUsedBytes: number;
		readonly externalBytes: number;
	};
}
