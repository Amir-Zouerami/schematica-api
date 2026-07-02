import { ApiProperty } from '@nestjs/swagger';

import { AuditEventResponseDto } from './audit-event-response.dto';

class AuditEventPaginationMetaDto {
	@ApiProperty()
	readonly page!: number;

	@ApiProperty()
	readonly pageSize!: number;

	@ApiProperty()
	readonly totalItems!: number;

	@ApiProperty()
	readonly totalPages!: number;
}

/** Paginated audit event response. */
export class AuditEventListResponseDto {
	@ApiProperty({ type: [AuditEventResponseDto] })
	readonly items!: readonly AuditEventResponseDto[];

	@ApiProperty({ type: AuditEventPaginationMetaDto })
	readonly meta!: AuditEventPaginationMetaDto;
}
