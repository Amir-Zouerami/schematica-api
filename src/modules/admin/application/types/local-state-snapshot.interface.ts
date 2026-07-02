export interface LocalStateSnapshotCollection {
	readonly name: string;
	readonly records: readonly Readonly<Record<string, unknown>>[];
}

export interface LocalStateSnapshot {
	readonly version: 1;
	readonly exportedAt: string;
	readonly collections: readonly LocalStateSnapshotCollection[];
}
