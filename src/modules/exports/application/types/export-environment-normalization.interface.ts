export interface NormalizeEnvironmentVariablesInput {
	readonly variables: readonly {
		readonly key: string;
		readonly value: string;
		readonly enabled: boolean;
		readonly secret: boolean;
	}[];
	readonly includeSecretValues: boolean;
}

export interface NormalizeEnvironmentBaseUrlInput {
	readonly variable:
		| {
				readonly value: string;
				readonly secret: boolean;
		  }
		| undefined;
	readonly includeSecretValue: boolean;
}
