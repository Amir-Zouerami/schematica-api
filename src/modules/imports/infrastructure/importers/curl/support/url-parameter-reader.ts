import type {
	RawUrlParameterPairState,
	UrlParameterState,
} from '../types/url-parameter-state.interface';

/**
 * Reads query or form parameter strings without losing the original encoded value. Native
 * URLSearchParams is still useful for decoding, but by itself it discards whether a value arrived as
 * Persian text or as a percent-encoded octet sequence. Schematica keeps both because import preview
 * should be human-readable while round-trip diagnostics must prove the original cURL was not erased.
 */
export function readUrlEncodedParameters(rawInput: string): readonly UrlParameterState[] {
	const input = rawInput.startsWith('?') ? rawInput.slice(1) : rawInput;
	if (input.length === 0) return [];

	const grouped = new Map<
		string,
		{ readonly decodedValues: string[]; readonly rawValues: string[] }
	>();

	for (const pair of splitParameterPairs(input)) {
		const decodedName = decodeUrlComponent(pair.name);
		const decodedValue = decodeUrlComponent(pair.value);
		const existing = grouped.get(decodedName) ?? { decodedValues: [], rawValues: [] };
		existing.decodedValues.push(decodedValue);
		existing.rawValues.push(pair.value);
		grouped.set(decodedName, existing);
	}

	return Array.from(grouped.entries()).map(([name, values]) => ({
		name,
		values: values.decodedValues,
		rawValues: values.rawValues,
	}));
}

function splitParameterPairs(input: string): readonly RawUrlParameterPairState[] {
	return input
		.split('&')
		.filter((part) => part.length > 0)
		.map((part) => {
			const separatorIndex = part.indexOf('=');
			if (separatorIndex < 0) return { name: part, value: '' };
			return { name: part.slice(0, separatorIndex), value: part.slice(separatorIndex + 1) };
		});
}

function decodeUrlComponent(value: string): string {
	try {
		return decodeURIComponent(value.replace(/\+/g, ' '));
	} catch {
		return value;
	}
}
