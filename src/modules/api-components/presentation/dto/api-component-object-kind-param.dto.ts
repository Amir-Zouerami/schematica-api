import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import type { ApiComponentObjectKind } from '@/modules/api-components/domain/types/api-component-object-kind.type';

import { apiComponentObjectKinds } from '@/modules/api-components/domain/types/api-component-object-kind.type';

/** Route parameter selecting a reusable non-schema OpenAPI component family. */
export class ApiComponentObjectKindParamDto {
	@ApiProperty({ enum: apiComponentObjectKinds, example: 'parameters' })
	@IsIn(apiComponentObjectKinds)
	readonly componentKind!: ApiComponentObjectKind;
}
