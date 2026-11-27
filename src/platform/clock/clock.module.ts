import { Module } from '@nestjs/common';

import { CLOCK } from '@/shared/application/tokens/clock.token';

import { SystemClockService } from './system-clock.service';

/**
 * Binds the application clock port to the runtime system clock. Future tests can replace this
 * provider without changing use-cases or domain entities.
 */
@Module({
	providers: [
		{
			provide: CLOCK,
			useClass: SystemClockService,
		},
	],
	exports: [CLOCK],
})
export class ClockModule {}
