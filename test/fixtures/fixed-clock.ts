import type { Clock } from '@/shared/application/types/clock.interface';

/** Deterministic clock so expiry-sensitive tests do not depend on the real date. */
export class FixedClock implements Clock {
	constructor(private readonly instant: Date) {}

	now(): Date {
		return new Date(this.instant);
	}
}
