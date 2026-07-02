export type Success<TValue> = {
	readonly ok: true;
	readonly value: TValue;
};

export type Failure<TError> = {
	readonly ok: false;
	readonly error: TError;
};

/**
 * Small result primitive for domain/application flows where failure is expected and should not be
 * modeled as an exception. Use exceptions for programmer/configuration faults; use Result for
 * business branches that callers are expected to handle.
 */
export type Result<TValue, TError> = Success<TValue> | Failure<TError>;

export function success<TValue>(value: TValue): Success<TValue> {
	return { ok: true, value };
}

export function failure<TError>(error: TError): Failure<TError> {
	return { ok: false, error };
}
