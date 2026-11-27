import { ApiProperty } from '@nestjs/swagger';

import type {
	ApiComponentObjectKind,
	ApiComponentObjectSectionKey,
} from '@/modules/api-components/domain/types/api-component-object-kind.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { apiComponentObjectKinds } from '@/modules/api-components/domain/types/api-component-object-kind.type';

/** Reusable non-schema component object returned to API editors. */
export class ApiComponentObjectResponseDto {
	@ApiProperty({ enum: apiComponentObjectKinds, example: 'parameters' })
	readonly kind!: ApiComponentObjectKind;

	@ApiProperty({ example: 'parameters' })
	readonly sectionKey!: ApiComponentObjectSectionKey;

	@ApiProperty({ example: 'LimitParam' })
	readonly name!: string;

	@ApiProperty({ nullable: true, example: 'Maximum number of results.' })
	readonly description!: string | null;

	@ApiProperty({ nullable: true, example: false })
	readonly required!: boolean | null;

	@ApiProperty({ type: 'object', additionalProperties: true })
	readonly rawComponent!: OpenApiJsonObject;
}
