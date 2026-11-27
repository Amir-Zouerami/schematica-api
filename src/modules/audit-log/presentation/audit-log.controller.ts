import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { ListAuditEventsUseCase } from '../application/use-cases/list-audit-events.use-case';
import { AuditEventListResponseDto } from './dto/audit-event-list-response.dto';
import { ListAuditEventsQueryDto } from './dto/list-audit-events-query.dto';
import { toAuditEventListResponseDto } from './mappers/audit-event-response.mapper';

/** HTTP adapter for project-scoped audit history. */
@ApiTags('Audit Log')
@Controller('projects/:projectId/audit-events')
export class AuditLogController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listAuditEvents: ListAuditEventsUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List project audit events' })
	@ApiOkResponse({ type: AuditEventListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ListAuditEventsQueryDto,
	): Promise<AuditEventListResponseDto> {
		const result = await this.listAuditEvents.execute({
			projectId: parseEntityId(projectId),
			actor: this.currentActor.getRequiredActor(),
			page: query.page,
			pageSize: query.pageSize,
		});

		return toAuditEventListResponseDto(result);
	}
}
