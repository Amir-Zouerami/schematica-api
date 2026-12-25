/** A named set of variables that came with an import, to become a project environment. */
export interface ImportedEnvironment {
	readonly name: string;
	readonly variables: readonly ImportedEnvironmentVariable[];
}

export interface ImportedEnvironmentVariable {
	readonly key: string;
	readonly value: string;
	readonly enabled: boolean;
	/** Secrets keep their place in the environment, but nothing sensitive travels in an import. */
	readonly secret: boolean;
	readonly description: string | null;
}
