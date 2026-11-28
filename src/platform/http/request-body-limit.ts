import type { NestExpressApplication } from '@nestjs/platform-express';

/** Whole OpenAPI documents and profile pictures arrive as JSON, far above the 100 KB default. */
export function acceptLargeBodies(app: NestExpressApplication): void {
	app.useBodyParser('json', { limit: '12mb' });
}
