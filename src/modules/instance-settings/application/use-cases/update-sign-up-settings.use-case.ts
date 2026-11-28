import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { InstanceAuthorizer } from '@/shared/application/types/instance-authorizer.interface';
import type { SignUpSettings } from '@/shared/application/types/sign-up-settings.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { toAuditActor } from '@/modules/audit-log/application/to-audit-actor';
import { AUDIT_RECORDER } from '@/modules/audit-log/application/tokens/audit-log.tokens';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { INSTANCE_AUTHORIZER } from '@/shared/application/tokens/instance-authorizer.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { SignUpSettingsRepository } from '../types/sign-up-settings-repository.interface';

import { SIGN_UP_SETTINGS_REPOSITORY } from '../tokens/instance-settings.tokens';

export interface UpdateSignUpSettingsCommand {
	readonly actor: AuthenticatedActor;
	/** Only the switches being changed, so two administrators never undo each other. */
	readonly changes: Partial<SignUpSettings>;
}

@Injectable()
export class UpdateSignUpSettingsUseCase implements UseCase<
	UpdateSignUpSettingsCommand,
	SignUpSettings
> {
	constructor(
		@Inject(INSTANCE_AUTHORIZER)
		private readonly instance: InstanceAuthorizer,
		@Inject(SIGN_UP_SETTINGS_REPOSITORY)
		private readonly settings: SignUpSettingsRepository,
		@Inject(AUDIT_RECORDER)
		private readonly audit: AuditRecorder,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
	) {}

	async execute(command: UpdateSignUpSettingsCommand): Promise<SignUpSettings> {
		await this.instance.requireAdmin(command.actor);

		return this.transactions.withTransaction(
			async () => {
				const next = { ...(await this.settings.current()), ...command.changes };
				await this.settings.save(next, this.clock.now());
				await this.audit.execute({
					projectId: null,
					action: 'instance.sign_up_updated',
					actor: toAuditActor(command.actor),
					subject: { type: 'instance' },
					summary: 'Changed who may create their own account.',
					metadata: { password: next.password, external: next.external },
				});
				return next;
			},
			{ label: 'instance.update_sign_up' },
		);
	}
}
