import { Module } from '@nestjs/common';

import { ClockModule } from '@/platform/clock/clock.module';
import { EnvModule } from '@/platform/config/env.module';
import { IdentityModule } from '@/platform/identity/identity.module';

import { AccessControlModule } from '../access-control/access-control.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import {
	COLLABORATION_POLICY,
	COLLABORATION_REPOSITORY,
} from './application/tokens/collaboration.tokens';
import { AcquireCollaborationLockUseCase } from './application/use-cases/acquire-collaboration-lock.use-case';
import { CleanupCollaborationStateUseCase } from './application/use-cases/cleanup-collaboration-state.use-case';
import { GetCollaborationStateUseCase } from './application/use-cases/get-collaboration-state.use-case';
import { HeartbeatPresenceUseCase } from './application/use-cases/heartbeat-presence.use-case';
import { LeavePresenceUseCase } from './application/use-cases/leave-presence.use-case';
import { ReleaseCollaborationLockUseCase } from './application/use-cases/release-collaboration-lock.use-case';
import { RenewCollaborationLockUseCase } from './application/use-cases/renew-collaboration-lock.use-case';
import { CollaborationDiagnosticsService } from './infrastructure/collaboration-diagnostics.service';
import { EnvCollaborationPolicyService } from './infrastructure/env-collaboration-policy.service';
import { InMemoryCollaborationRepository } from './infrastructure/in-memory-collaboration.repository';
import { CollaborationController } from './presentation/collaboration.controller';

/**
 * Collaboration module. It currently exposes HTTP-driven presence/lock APIs; WebSocket delivery can
 * later publish the same repository state without changing editor use-cases.
 */
@Module({
	imports: [EnvModule, ClockModule, IdentityModule, AccessControlModule, AuditLogModule],
	controllers: [CollaborationController],
	providers: [
		GetCollaborationStateUseCase,
		HeartbeatPresenceUseCase,
		LeavePresenceUseCase,
		AcquireCollaborationLockUseCase,
		RenewCollaborationLockUseCase,
		ReleaseCollaborationLockUseCase,
		CleanupCollaborationStateUseCase,
		CollaborationDiagnosticsService,
		{
			provide: COLLABORATION_POLICY,
			useClass: EnvCollaborationPolicyService,
		},
		{
			provide: COLLABORATION_REPOSITORY,
			useClass: InMemoryCollaborationRepository,
		},
	],
	exports: [
		CollaborationDiagnosticsService,
		CleanupCollaborationStateUseCase,
		COLLABORATION_REPOSITORY,
	],
})
export class CollaborationModule {}
