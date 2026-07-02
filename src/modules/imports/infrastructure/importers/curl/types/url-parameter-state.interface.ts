export interface UrlParameterState {
	readonly name: string;
	readonly values: readonly string[];
	readonly rawValues: readonly string[];
}

export interface RawUrlParameterPairState {
	readonly name: string;
	readonly value: string;
}
