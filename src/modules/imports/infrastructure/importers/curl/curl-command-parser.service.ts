import { ApplicationError } from '@/shared/application/application-error';

import type {
	CurlBasicAuthState,
	CurlBodyPartState,
	CurlCommandState,
	CurlHeaderState,
	CurlParseWarning,
	CurlQueryPartState,
} from './types/curl-command-state.interface';
import type {
	CurlInlineFlagState,
	CurlParserAccumulator,
} from './types/curl-parser-state.interface';

const methodFlags = new Set(['-X', '--request']);
const headMethodFlags = new Set(['-I', '--head']);
const headerFlags = new Set(['-H', '--header']);
const urlFlags = new Set(['--url']);
const userFlags = new Set(['-u', '--user', '--proxy-user']);
const cookieFlags = new Set(['-b', '--cookie']);
const appendDataToQueryFlags = new Set(['-G', '--get']);
const urlQueryFlags = new Set(['--url-query']);
const rawDataFlags = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-ascii']);
const urlEncodedDataFlags = new Set(['--data-urlencode']);
const jsonDataFlags = new Set(['--json']);
const multipartDataFlags = new Set(['-F', '--form', '--form-string']);
const ignoredBooleanFlags = new Set([
	'-i',
	'--include',
	'-k',
	'--insecure',
	'-L',
	'--location',
	'-s',
	'--silent',
	'-S',
	'--show-error',
	'-v',
	'--verbose',
	'--compressed',
]);
const ignoredValueFlags = new Set([
	'-A',
	'--user-agent',
	'--connect-timeout',
	'--max-time',
	'--retry',
]);

/**
 * Parses the subset of cURL syntax that represents HTTP request semantics. It avoids WebAssembly and
 * shell execution entirely; unsupported flags become preview warnings instead of data loss.
 */
export class CurlCommandParserService {
	parse(command: string): CurlCommandState {
		const tokens = tokenizeCurlCommand(command);

		if (tokens.length === 0 || tokens[0] !== 'curl') {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'The cURL import must start with curl.',
			);
		}

		const state: CurlParserAccumulator = {
			method: undefined,
			url: undefined,
			bodyParts: [],
			queryParts: [],
			headers: [],
			basicAuth: undefined,
			appendDataToQuery: false,
			warnings: [],
		};

		for (let index = 1; index < tokens.length; index += 1) {
			const token = tokens[index];
			if (token === undefined) continue;

			const consumed = this.consumeToken(tokens, index, token, state);
			index += consumed;
		}

		const body = mergeBodyParts(state.bodyParts);
		const method = resolveMethod(state.method, body, state.appendDataToQuery);

		return buildCurlCommandState({
			method,
			url: state.url,
			headers: state.headers,
			body,
			bodyParts: state.bodyParts,
			queryParts: state.queryParts,
			basicAuth: state.basicAuth,
			appendDataToQuery: state.appendDataToQuery,
			warnings: state.warnings,
		});
	}

	private consumeToken(
		tokens: readonly string[],
		index: number,
		token: string,
		state: CurlParserAccumulator,
	): number {
		const compactFlag = readCompactShortFlag(token);
		const inlineFlag = compactFlag ?? readInlineFlag(token);

		if (inlineFlag !== null) {
			this.consumeFlagValue(inlineFlag.name, inlineFlag.value, state);
			return 0;
		}

		if (headMethodFlags.has(token)) {
			state.method = 'HEAD';
			return 0;
		}

		if (appendDataToQueryFlags.has(token)) {
			state.appendDataToQuery = true;
			return 0;
		}

		if (ignoredBooleanFlags.has(token)) return 0;

		if (isValueFlag(token)) {
			this.consumeFlagValue(token, readRequiredValue(tokens, index, token), state);
			return 1;
		}

		if (ignoredValueFlags.has(token)) {
			readRequiredValue(tokens, index, token);
			return 1;
		}

		if (token.startsWith('-')) {
			state.warnings.push({
				code: 'CURL_FLAG_IGNORED',
				message: `The ${token} flag is not represented in the generated OpenAPI document.`,
			});
			return 0;
		}

		state.url ??= token;
		return 0;
	}

	private consumeFlagValue(name: string, value: string, state: CurlParserAccumulator): void {
		if (methodFlags.has(name)) {
			state.method = value.toUpperCase();
			return;
		}

		if (urlFlags.has(name)) {
			state.url = value;
			return;
		}

		if (urlQueryFlags.has(name)) {
			state.queryParts.push({ sourceFlag: name, value });
			return;
		}

		if (
			rawDataFlags.has(name) ||
			urlEncodedDataFlags.has(name) ||
			jsonDataFlags.has(name) ||
			multipartDataFlags.has(name)
		) {
			state.bodyParts.push({
				sourceFlag: name,
				value,
				urlEncoded: urlEncodedDataFlags.has(name),
				multipart: multipartDataFlags.has(name),
				json: jsonDataFlags.has(name),
			});
			return;
		}

		if (headerFlags.has(name)) {
			state.headers.push(parseHeader(value, state.warnings));
			return;
		}

		if (cookieFlags.has(name)) {
			state.headers.push({ name: 'Cookie', value });
			return;
		}

		if (userFlags.has(name)) {
			state.basicAuth = parseBasicAuth(value);
			state.warnings.push({
				code: 'CURL_AUTH_CREDENTIALS_OMITTED',
				message:
					'Basic authentication was detected, but credentials are not copied into the OpenAPI document.',
			});
			return;
		}

		state.warnings.push({
			code: 'CURL_FLAG_IGNORED',
			message: `The ${name} flag is not represented in the generated OpenAPI document.`,
		});
	}
}

function tokenizeCurlCommand(command: string): string[] {
	const normalized = command.replace(/\\\r?\n/g, ' ');
	const tokens: string[] = [];
	let current = '';
	let quote: 'single' | 'double' | null = null;
	let escaping = false;

	for (const char of normalized) {
		if (escaping) {
			current += char;
			escaping = false;
			continue;
		}

		if (char === '\\' && quote !== 'single') {
			escaping = true;
			continue;
		}

		if (char === "'" && quote !== 'double') {
			quote = quote === 'single' ? null : 'single';
			continue;
		}

		if (char === '"' && quote !== 'single') {
			quote = quote === 'double' ? null : 'double';
			continue;
		}

		if (/\s/u.test(char) && quote === null) {
			if (current.length > 0) {
				tokens.push(current);
				current = '';
			}
			continue;
		}

		current += char;
	}

	if (escaping) current += '\\';
	if (quote !== null) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'The cURL command contains an unterminated quoted string.',
		);
	}
	if (current.length > 0) tokens.push(current);

	return tokens;
}

function readInlineFlag(token: string): CurlInlineFlagState | null {
	const separatorIndex = token.indexOf('=');
	if (!token.startsWith('-') || separatorIndex < 1) return null;

	return {
		name: token.slice(0, separatorIndex),
		value: token.slice(separatorIndex + 1),
	};
}

function readCompactShortFlag(token: string): CurlInlineFlagState | null {
	if (token.length <= 2 || !token.startsWith('-') || token.startsWith('--')) return null;

	const name = token.slice(0, 2);
	if (!isValueFlag(name)) return null;

	return { name, value: token.slice(2) };
}

function isValueFlag(token: string): boolean {
	return (
		methodFlags.has(token) ||
		headerFlags.has(token) ||
		rawDataFlags.has(token) ||
		urlEncodedDataFlags.has(token) ||
		jsonDataFlags.has(token) ||
		multipartDataFlags.has(token) ||
		urlQueryFlags.has(token) ||
		urlFlags.has(token) ||
		cookieFlags.has(token) ||
		userFlags.has(token)
	);
}

function readRequiredValue(tokens: readonly string[], flagIndex: number, flag: string): string {
	const value = tokens[flagIndex + 1];

	if (value === undefined) {
		throw new ApplicationError('VALIDATION_FAILED', `The ${flag} flag requires a value.`);
	}

	return value;
}

function parseHeader(rawHeader: string, warnings: CurlParseWarning[]): CurlHeaderState {
	const separatorIndex = rawHeader.indexOf(':');

	if (separatorIndex < 1) {
		warnings.push({
			code: 'CURL_HEADER_IGNORED',
			message: `The header "${rawHeader}" does not use the expected Name: value format.`,
		});
		return { name: rawHeader.trim(), value: '' };
	}

	return {
		name: rawHeader.slice(0, separatorIndex).trim(),
		value: rawHeader.slice(separatorIndex + 1).trim(),
	};
}

function parseBasicAuth(rawValue: string): CurlBasicAuthState {
	const separatorIndex = rawValue.indexOf(':');
	if (separatorIndex < 0) return { username: rawValue, passwordProvided: false };

	return {
		username: rawValue.slice(0, separatorIndex),
		passwordProvided: rawValue.slice(separatorIndex + 1).length > 0,
	};
}

function mergeBodyParts(parts: readonly CurlBodyPartState[]): string | undefined {
	if (parts.length === 0) return undefined;
	return parts.map((part) => part.value).join('&');
}

function resolveMethod(
	method: string | undefined,
	body: string | undefined,
	appendDataToQuery: boolean,
): string | undefined {
	if (method !== undefined) return method;
	if (body !== undefined && !appendDataToQuery) return 'POST';
	return undefined;
}

function buildCurlCommandState(input: {
	readonly method: string | undefined;
	readonly url: string | undefined;
	readonly headers: readonly CurlHeaderState[];
	readonly body: string | undefined;
	readonly bodyParts: readonly CurlBodyPartState[];
	readonly queryParts: readonly CurlQueryPartState[];
	readonly basicAuth: CurlBasicAuthState | undefined;
	readonly appendDataToQuery: boolean;
	readonly warnings: readonly CurlParseWarning[];
}): CurlCommandState {
	return {
		...(input.method !== undefined ? { method: input.method } : {}),
		...(input.url !== undefined ? { url: input.url } : {}),
		headers: input.headers,
		...(input.body !== undefined ? { body: input.body } : {}),
		bodyParts: input.bodyParts,
		queryParts: input.queryParts,
		...(input.basicAuth !== undefined ? { basicAuth: input.basicAuth } : {}),
		appendDataToQuery: input.appendDataToQuery,
		warnings: input.warnings,
	};
}
