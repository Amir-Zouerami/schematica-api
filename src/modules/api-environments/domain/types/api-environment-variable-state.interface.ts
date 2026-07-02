/**
 * Environment variable stored for project-scoped API clients and exports. Secret values are kept in
 * the same state shape for now so future encrypted-at-rest storage can be added behind the repository
 * without changing use-cases or DTOs.
 */
export interface ApiEnvironmentVariableState {
	readonly key: string;
	readonly value: string;
	readonly enabled: boolean;
	readonly secret: boolean;
	readonly description: string | null;
}
