/**
 * Application-facing clock contract. Use-cases depend on this abstraction so tests can freeze time
 * without reaching into platform code or monkey-patching global Date behavior.
 */
export interface Clock {
	now(): Date;
}
