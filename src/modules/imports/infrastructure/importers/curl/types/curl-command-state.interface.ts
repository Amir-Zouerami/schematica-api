/**
 * Parsed cURL command state before conversion to OpenAPI. This is deliberately smaller than a shell
 * AST; the importer only cares about request semantics that can safely become OpenAPI data.
 */
export interface CurlCommandState {
	readonly method?: string;
	readonly url?: string;
	readonly headers: readonly CurlHeaderState[];
	readonly body?: string;
	readonly bodyParts: readonly CurlBodyPartState[];
	readonly queryParts: readonly CurlQueryPartState[];
	readonly basicAuth?: CurlBasicAuthState;
	readonly appendDataToQuery: boolean;
	readonly warnings: readonly CurlParseWarning[];
}

export interface CurlHeaderState {
	readonly name: string;
	readonly value: string;
}

export interface CurlQueryPartState {
	readonly sourceFlag: string;
	readonly value: string;
}

export interface CurlBodyPartState {
	readonly sourceFlag: string;
	readonly value: string;
	readonly urlEncoded: boolean;
	readonly multipart: boolean;
	readonly json: boolean;
}

export interface CurlBasicAuthState {
	readonly username: string;
	readonly passwordProvided: boolean;
}

export interface CurlParseWarning {
	readonly code: string;
	readonly message: string;
}
