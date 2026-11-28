/** Far deeper than any real API description, and shallow enough for everything that walks one. */
export const maximumJsonNesting = 200;

export const jsonNestingRefusal =
	'The document is nested too deeply, or refers to itself, to be processed.';

/**
 * Whether a parsed value stays within the nesting limit. A value that contains itself, which YAML
 * anchors can express, does not.
 */
export function isWithinJsonNesting(value: unknown): boolean {
	// Heights are remembered, so a value shared in many places is walked once.
	const heights = new Map<object, number>();
	const open = new Set<object>();

	const heightOf = (node: unknown, depth: number): number => {
		if (typeof node !== 'object' || node === null) return 0;
		const known = heights.get(node);
		if (known !== undefined) return known;
		if (open.has(node) || depth >= maximumJsonNesting) return Number.POSITIVE_INFINITY;
		open.add(node);
		let tallest = 0;
		for (const child of Object.values(node)) {
			tallest = Math.max(tallest, heightOf(child, depth + 1));
		}
		open.delete(node);
		heights.set(node, tallest + 1);
		return tallest + 1;
	};

	return heightOf(value, 0) <= maximumJsonNesting;
}
