import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';

import { ListInstanceAuditEventsUseCase } from '../application/use-cases/list-instance-audit-events.use-case';
import { AuditEventListResponseDto } from './dto/audit-event-list-response.dto';
import { ListInstanceAuditEventsQueryDto } from './dto/list-instance-audit-events-query.dto';
import { toAuditEventListResponseDto } from './mappers/audit-event-response.mapper';

@ApiTags('Admin')
@Controller('admin/audit-events')
export class InstanceAuditController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listEvents: ListInstanceAuditEventsUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List audit events across the instance' })
	@ApiOkResponse({ type: AuditEventListResponseDto })
	async list(
		@Query() query: ListInstanceAuditEventsQueryDto,
	): Promise<AuditEventListResponseDto> {
		const result = await this.listEvents.execute({
			actor: this.currentActor.getRequiredActor(),
			page: query.page,
			pageSize: query.pageSize,
			filter: {
				...(query.actorId === undefined ? {} : { actorId: query.actorId }),
				...(query.action === undefined ? {} : { action: query.action }),
				...(query.targetId === undefined ? {} : { targetId: query.targetId }),
			},
		});
		return toAuditEventListResponseDto(result);
	}
}
