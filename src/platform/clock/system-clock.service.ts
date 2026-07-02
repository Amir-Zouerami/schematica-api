import { Injectable } from '@nestjs/common';

import type { Clock } from '@/shared/application/types/clock.interface';

/**
 * Production clock implementation. It is intentionally tiny, but the abstraction matters because
 * timestamps are part of audit, import, collaboration, and optimistic-concurrency behavior.
 */
@Injectable()
export class SystemClockService implements Clock {
	now(): Date {
		return new Date();
	}
}
