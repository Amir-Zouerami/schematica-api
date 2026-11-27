export type CliCommandName =
	| 'serve'
	| 'healthcheck'
	| 'database-check'
	| 'add-samples'
	| 'production-check'
	| 'init-config'
	| 'help';

export interface ParsedCliCommand {
	readonly command: CliCommandName;
	readonly flags: Readonly<Record<string, string>>;
	readonly positional: readonly string[];
}

const knownCommands = new Set<CliCommandName>([
	'serve',
	'healthcheck',
	'database-check',
	'add-samples',
	'production-check',
	'init-config',
	'help',
]);
const flagNamePattern = /^[a-z][a-z0-9-]*$/u;

export function parseCliCommand(argv: readonly string[]): ParsedCliCommand {
	const [firstArg, ...rest] = argv;
	const command = resolveCommand(firstArg);
	const tokens =
		command === 'serve' && firstArg !== 'serve' && firstArg !== undefined ? argv : rest;
	const { flags, positional } = parseFlags(tokens);

	return { command, flags, positional };
}

export function readBooleanFlag(flags: Readonly<Record<string, string>>, name: string): boolean {
	const value = flags[name];
	if (value === undefined) return false;
	return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function resolveCommand(firstArg: string | undefined): CliCommandName {
	if (firstArg === undefined) return 'serve';
	if (firstArg === '--help' || firstArg === '-h') return 'help';
	if (knownCommands.has(firstArg as CliCommandName)) return firstArg as CliCommandName;
	if (firstArg.startsWith('-')) return 'serve';
	return 'help';
}

function parseFlags(tokens: readonly string[]): {
	readonly flags: Readonly<Record<string, string>>;
	readonly positional: readonly string[];
} {
	const flags: Record<string, string> = {};
	const positional: string[] = [];

	for (let index = 0; index < tokens.length; index += 1) {
		const token = tokens[index];
		if (token === undefined) continue;

		if (!token.startsWith('--')) {
			positional.push(token);
			continue;
		}

		const withoutPrefix = token.slice(2);
		const equalsIndex = withoutPrefix.indexOf('=');
		const name = equalsIndex === -1 ? withoutPrefix : withoutPrefix.slice(0, equalsIndex);
		if (!flagNamePattern.test(name)) {
			throw new Error(`Invalid CLI flag name "${name}".`);
		}

		if (equalsIndex !== -1) {
			flags[name] = withoutPrefix.slice(equalsIndex + 1);
			continue;
		}

		const nextToken = tokens[index + 1];
		if (nextToken !== undefined && !nextToken.startsWith('--')) {
			flags[name] = nextToken;
			index += 1;
			continue;
		}

		flags[name] = 'true';
	}

	return { flags, positional };
}
