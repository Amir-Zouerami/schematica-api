/**
 * Dependency-injection token for the application clock. Keeping the token outside the platform
 * layer lets application modules depend on the abstraction without importing infrastructure.
 */
export const CLOCK = Symbol('CLOCK');
