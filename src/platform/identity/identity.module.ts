import { Module } from '@nestjs/common';

import { HttpModule } from '../http/http.module';
import { CurrentActorService } from './current-actor.service';

/**
 * Platform identity module. It exposes the current actor to presentation adapters without choosing
 * the final authentication mechanism yet.
 */
@Module({
	imports: [HttpModule],
	providers: [CurrentActorService],
	exports: [CurrentActorService],
})
export class IdentityModule {}
