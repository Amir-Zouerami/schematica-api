/**
 * Rewrites `?` placeholders to PostgreSQL's numbered `$n` form. Question marks inside quoted strings
 * are left alone. Repositories pass all values as parameters, so a literal `?` should never appear.
 */
export function toNumberedPlaceholders(sql: string): string {
	let result = '';
	let index = 0;
	let quote: "'" | '"' | null = null;

	for (const character of sql) {
		if (quote !== null) {
			if (character === quote) quote = null;
			result += character;
		} else if (character === "'" || character === '"') {
			quote = character;
			result += character;
		} else if (character === '?') {
			index += 1;
			result += `$${String(index)}`;
		} else {
			result += character;
		}
	}

	return result;
}
