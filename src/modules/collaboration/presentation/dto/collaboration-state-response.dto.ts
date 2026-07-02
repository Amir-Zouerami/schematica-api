import { ApiProperty } from '@nestjs/swagger';

import { CollaborationLockResponseDto } from './collaboration-lock-response.dto';
import { CollaborationPresenceResponseDto } from './collaboration-presence-response.dto';

/** Project collaboration state response. */
export class CollaborationStateResponseDto {
	@ApiProperty({ type: [CollaborationPresenceResponseDto] })
	readonly presences!: readonly CollaborationPresenceResponseDto[];

	@ApiProperty({ type: [CollaborationLockResponseDto] })
	readonly locks!: readonly CollaborationLockResponseDto[];

	@ApiProperty()
	readonly staleItemsRemoved!: number;
}
