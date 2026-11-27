import { Inject, Injectable } from '@nestjs/common';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { AuditEventRepository } from '../types/audit-event-repository.interface';
import type { RecordAuditEventCommand } from '../types/record-audit-event.command';

import { AUDIT_EVENT_REPOSITORY } from '../tokens/audit-log.tokens';

/**
 * Appends a business audit event. The writer is intentionally small and reusable so feature
 * use-cases can record changes without learning repository details or future persistence choices.
 */
@Injectable()
export class RecordAuditEventUseCase
	implements AuditRecorder, UseCase<RecordAuditEventCommand, AuditEvent>
{
	constructor(
		@Inject(AUDIT_EVENT_REPOSITORY)
		private readonly auditEvents: AuditEventRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
	) {}

	async execute(command: RecordAuditEventCommand): Promise<AuditEvent> {
		const event = AuditEvent.create({
			id: createEntityId(),
			projectId: command.projectId,
			action: command.action,
			...(command.actor === undefined ? {} : { actor: command.actor }),
			subject: command.subject,
			summary: command.summary,
			...(command.metadata === undefined ? {} : { metadata: command.metadata }),
			occurredAt: this.clock.now(),
		});

		await this.auditEvents.append(event);
		return event;
	}
}
