import { Module } from '@nestjs/common';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

import { HttpModule } from '../http/http.module';
import { CurrentActorService } from './current-actor.service';

/**
 * Platform identity module. It exposes the current actor to presentation adapters without choosing
 * the final authentication mechanism yet.
 */
@Module({
	imports: [HttpModule],
	providers: [
		{ provide: CURRENT_ACTOR_PROVIDER, useExisting: CurrentActorService },
		CurrentActorService,
	],
	exports: [CURRENT_ACTOR_PROVIDER, CurrentActorService],
})
export class IdentityModule {}
