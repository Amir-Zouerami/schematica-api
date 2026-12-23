import type { ValidationError } from '@nestjs/common';

/**
 * One line per problem found in a request, each naming the field, so a person knows what to change. The framework's own wording ("must be a UUID", "should not be empty") is rewritten where
 * it says less than it could, and a field that was left out says so instead of "must be a string".
 */
export function describeValidationErrors(errors: readonly ValidationError[]): string[] {
	return errors.flatMap((error) => describeField(error, error.property));
}

function describeField(error: ValidationError, path: string): string[] {
	const own = ownMessages(error);
	const problems =
		own.length === 0
			? []
			: error.value === undefined
				? [`${path} is required`]
				: own.map((message) => rewrite(message, path));
	const nested = (error.children ?? []).flatMap((child) =>
		describeField(child, joinPath(path, child.property)),
	);
	return [...problems, ...nested];
}

/** Failures of a kind of value; when one is present, limits on its length or size say nothing useful. */
const typeChecks = new Set(['isString', 'isInt', 'isNumber', 'isBoolean', 'isArray', 'isObject']);

/**
 * What is wrong with the field itself. A value of the wrong kind also fails every limit written for
 * the right kind ("too long" for a number), so only the kind is reported then.
 */
function ownMessages(error: ValidationError): string[] {
	const entries = Object.entries(error.constraints ?? {});
	const wrongKind = entries.filter(([key]) => typeChecks.has(key));
	return (wrongKind.length > 0 ? wrongKind : entries).map(([, message]) => message);
}

/** Array positions read `links[2].url`; names read `members.role`. */
function joinPath(parent: string, child: string): string {
	return /^\d+$/.test(child) ? `${parent}[${child}]` : `${parent}.${child}`;
}

const rewrites: readonly (readonly [RegExp, (match: RegExpMatchArray) => string])[] = [
	// Before the plain UUID rule, which would also match it.
	[/^each value in (.+) must be a UUID$/, (m) => `every entry of ${m[1]} must be a valid id`],
	[
		/^(.+) must be shorter than or equal to (\d+) characters$/,
		(m) => `${m[1]} is too long: at most ${m[2]} characters`,
	],
	[/^(.+) must be longer than or equal to 1 characters?$/, (m) => `${m[1]} is required`],
	[
		/^(.+) must be longer than or equal to (\d+) characters$/,
		(m) => `${m[1]} is too short: at least ${m[2]} characters`,
	],
	[/^(.+) should not be empty$/, (m) => `${m[1]} is required`],
	[/^(.+) must be a UUID$/, (m) => `${m[1]} must be a valid id`],
	[/^(.+) must be a string$/, (m) => `${m[1]} must be text`],
	[/^(.+) must be an array$/, (m) => `${m[1]} must be a list`],
	[
		/^(.+) must contain no more than (\d+) elements$/,
		(m) => `${m[1]} can hold at most ${m[2]} entries`,
	],
	[/^(.+) must be a boolean value$/, (m) => `${m[1]} must be true or false`],
	[/^(.+) must be an integer number$/, (m) => `${m[1]} must be a whole number`],
	[/^(.+) must be an email$/, (m) => `${m[1]} must be a valid email address`],
];

function rewrite(message: string, path: string): string {
	// The framework names only the last part of a nested field, so the full path replaces it.
	const leaf = path.split(/[.[]/).filter(Boolean).at(-1)?.replace(/\]$/, '') ?? path;
	const each = 'each value in ';
	const named = message.startsWith(`${each}${leaf}`)
		? `${each}${path}${message.slice(each.length + leaf.length)}`
		: message.startsWith(leaf)
			? `${path}${message.slice(leaf.length)}`
			: message;
	for (const [pattern, replacement] of rewrites) {
		const match = named.match(pattern);
		if (match !== null) return replacement(match);
	}
	return named;
}
