import type { NestExpressApplication } from '@nestjs/platform-express';

import type { EnvService } from '../config/env.service';

/** What the Express application underneath needs, shared by the server and the tests. */
export function configureHttpApplication(app: NestExpressApplication, env: EnvService): void {
	// Whole OpenAPI documents and profile pictures arrive as JSON, far above the 100 KB default.
	app.useBodyParser('json', { limit: '12mb' });
	// Zero by default: a forwarding header anyone can write must not decide who they are.
	app.set('trust proxy', env.trustedProxyCount);
}
