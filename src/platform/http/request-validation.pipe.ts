import {
	type ArgumentMetadata,
	BadRequestException,
	Injectable,
	ValidationPipe,
} from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';
import { isWithinJsonNesting, jsonNestingRefusal } from '@/shared/utils/json-nesting';

import { describeValidationErrors } from './validation-messages';

/**
 * Validation for every request, which hands free-form JSON on exactly as it was sent. The framework
 * deletes members named like `constructor` or `toString` from any body as it converts it, and those
 * are ordinary names in an API's schemas and examples.
 */
@Injectable()
export class RequestValidationPipe extends ValidationPipe {
	constructor() {
		super({
			transform: true,
			whitelist: true,
			// The framework's own shape, an array of problems, with each one worded to be acted on.
			exceptionFactory: (errors) => new BadRequestException(describeValidationErrors(errors)),
		});
	}

	override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
		if (metadata.type !== 'body' || !isPlainObject(value)) {
			return super.transform(value, metadata);
		}

		assertAcceptable(value);
		// Copied first: the conversion removes members from the object it is given.
		const sent = structuredClone(value);
		const converted: unknown = await super.transform(value, metadata);
		if (typeof converted !== 'object' || converted === null) return converted;

		for (const [name, original] of Object.entries(sent)) {
			// Only what survived the whitelist, and only plain JSON: nested DTOs stay converted.
			if (Object.hasOwn(converted, name) && isPlainJson(Reflect.get(converted, name))) {
				Reflect.set(converted, name, original);
			}
		}
		return converted;
	}
}

function assertAcceptable(body: object): void {
	if (!isWithinJsonNesting(body)) {
		throw new ApplicationError('VALIDATION_FAILED', jsonNestingRefusal);
	}
	if (namesPrototype(body)) {
		// It would replace the object's prototype instead of being stored.
		throw new ApplicationError('VALIDATION_FAILED', 'A member cannot be named __proto__.');
	}
}

function namesPrototype(value: unknown): boolean {
	if (typeof value !== 'object' || value === null) return false;
	return Object.hasOwn(value, '__proto__') || Object.values(value).some(namesPrototype);
}

function isPlainObject(value: unknown): value is object {
	return (
		typeof value === 'object' &&
		value !== null &&
		Object.getPrototypeOf(value) === Object.prototype
	);
}

/** True unless the value is, or lists, an instance of a DTO class. */
function isPlainJson(value: unknown): boolean {
	if (Array.isArray(value)) return value.every(isPlainJson);
	return typeof value !== 'object' || value === null || isPlainObject(value);
}
