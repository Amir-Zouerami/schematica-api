import { Module } from '@nestjs/common';

import { CLIENT_ADDRESS_PROVIDER } from '@/shared/application/tokens/client-address-provider.token';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

import { HttpModule } from '../http/http.module';
import { RequestContextService } from '../http/request-context.service';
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
		{ provide: CLIENT_ADDRESS_PROVIDER, useExisting: RequestContextService },
	],
	exports: [CLIENT_ADDRESS_PROVIDER, CURRENT_ACTOR_PROVIDER, CurrentActorService],
})
export class IdentityModule {}
