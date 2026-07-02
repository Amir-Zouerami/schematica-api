import type {
	CurlBasicAuthState,
	CurlBodyPartState,
	CurlHeaderState,
	CurlQueryPartState,
	CurlParseWarning,
} from './curl-command-state.interface';

export interface CurlParserAccumulator {
	method: string | undefined;
	url: string | undefined;
	bodyParts: CurlBodyPartState[];
	queryParts: CurlQueryPartState[];
	headers: CurlHeaderState[];
	basicAuth: CurlBasicAuthState | undefined;
	appendDataToQuery: boolean;
	warnings: CurlParseWarning[];
}

export interface CurlInlineFlagState {
	readonly name: string;
	readonly value: string;
}
