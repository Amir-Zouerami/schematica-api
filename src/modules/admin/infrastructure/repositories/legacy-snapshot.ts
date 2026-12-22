import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { nameKey } from '@/shared/domain/name-key';

type Record = Readonly<globalThis.Record<string, unknown>>;

const isRecord = (value: unknown): value is Record =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Snapshots made before namespaces hold projects without a namespace or a name key. They go into the
 * default namespace, the way the database upgrade files its projects there. Names must be unique
 * there now, so the later of two projects with one name gets ` (2)`, ` (3)` and so on.
 */
export function upgradeLegacyProjects(records: readonly unknown[]): readonly unknown[] {
	const isLegacy = (record: unknown): record is Record =>
		isRecord(record) &&
		typeof record['name'] === 'string' &&
		!('namespace_id' in record) &&
		!('name_key' in record);

	const taken = new Set(
		records
			.filter((record): record is Record => isRecord(record) && !isLegacy(record))
			.filter((record) => record['namespace_id'] === defaultNamespaceId)
			.map((record) => String(record['name_key'])),
	);
	const upgraded = new Map<Record, Record>();
	const oldestFirst = records
		.filter(isLegacy)
		.sort((left, right) =>
			`${String(left['created_at'])}${String(left['id'])}`.localeCompare(
				`${String(right['created_at'])}${String(right['id'])}`,
			),
		);
	for (const record of oldestFirst) {
		const base = String(record['name']).trim();
		let name = base;
		for (let copy = 2; taken.has(nameKey(name)); copy += 1) name = `${base} (${String(copy)})`;
		taken.add(nameKey(name));
		upgraded.set(record, {
			...record,
			name,
			namespace_id: defaultNamespaceId,
			name_key: nameKey(name),
		});
	}
	return records.map((record) => (isRecord(record) ? (upgraded.get(record) ?? record) : record));
}

/** Import jobs of snapshots made before imports carried environments have none. */
export function upgradeLegacyImportJobs(records: readonly unknown[]): readonly unknown[] {
	return records.map((record) =>
		isRecord(record) && !('environments' in record)
			? { ...record, environments: '[]' }
			: record,
	);
}
