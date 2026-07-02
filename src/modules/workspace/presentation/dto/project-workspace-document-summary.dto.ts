import { ApiProperty } from '@nestjs/swagger';

class ProjectWorkspaceComponentGroupDto {
	@ApiProperty({
		enum: [
			'schemas',
			'responses',
			'parameters',
			'examples',
			'requestBodies',
			'headers',
			'securitySchemes',
			'links',
			'callbacks',
			'pathItems',
		],
	})
	kind!: string;

	@ApiProperty()
	count!: number;
}

export class ProjectWorkspaceDocumentSummaryDto {
	@ApiProperty()
	revision!: number;

	@ApiProperty()
	etag!: string;

	@ApiProperty()
	title!: string;

	@ApiProperty()
	version!: string;

	@ApiProperty()
	openapiVersion!: string;

	@ApiProperty()
	pathCount!: number;

	@ApiProperty()
	operationCount!: number;

	@ApiProperty()
	schemaCount!: number;

	@ApiProperty()
	componentCount!: number;

	@ApiProperty({ type: [ProjectWorkspaceComponentGroupDto] })
	componentGroups!: readonly ProjectWorkspaceComponentGroupDto[];

	@ApiProperty()
	webhookCount!: number;

	@ApiProperty()
	serverCount!: number;

	@ApiProperty()
	tagCount!: number;

	@ApiProperty()
	securitySchemeCount!: number;

	@ApiProperty()
	updatedAt!: string;
}
