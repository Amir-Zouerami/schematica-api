import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';

import { AppModule } from '@/app.module';

/** Root module compilation catches feature-module cycles that unit tests cannot see. */
describe('AppModule composition', () => {
	it('compiles without undefined feature modules', async () => {
		const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

		expect(moduleRef).toBeDefined();
		await moduleRef.close();
	});
});
