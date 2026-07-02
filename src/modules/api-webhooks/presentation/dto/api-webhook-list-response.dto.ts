import { ApiProperty } from '@nestjs/swagger';

import { ApiWebhookResponseDto } from './api-webhook-response.dto';

export class ApiWebhookListResponseDto {
	@ApiProperty()
	readonly revision!: number;

	@ApiProperty({ example: 'W/"api-document-revision-7"' })
	readonly etag!: string;

	@ApiProperty({ type: [ApiWebhookResponseDto] })
	readonly webhooks!: ApiWebhookResponseDto[];
}
