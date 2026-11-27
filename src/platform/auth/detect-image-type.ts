const signatures: readonly (readonly [string, readonly number[]])[] = [
	['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
	['image/jpeg', [0xff, 0xd8, 0xff]],
	['image/gif', [0x47, 0x49, 0x46, 0x38]],
];

/** Recognizes the accepted formats by their leading bytes. */
export function detectImageType(content: Buffer): string | null {
	const found = signatures.find(([, bytes]) =>
		bytes.every((byte, index) => content[index] === byte),
	);
	return found?.[0] ?? null;
}
