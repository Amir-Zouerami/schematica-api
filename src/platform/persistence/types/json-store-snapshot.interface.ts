export interface JsonStoreSnapshotCollection {
	readonly name: string;
	readonly records: readonly Readonly<Record<string, unknown>>[];
}

export interface JsonStoreSnapshot {
	readonly version: 1;
	readonly exportedAt: string;
	readonly collections: readonly JsonStoreSnapshotCollection[];
}
