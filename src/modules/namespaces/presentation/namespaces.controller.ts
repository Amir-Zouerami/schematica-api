import {
	Body,
	Controller,
	Delete,
	Get,
	Headers,
	HttpCode,
	Inject,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
} from '@nestjs/common';
import {
	ApiCreatedResponse,
	ApiHeader,
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { ApplicationError } from '@/shared/application/application-error';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { parseEntityId } from '@/shared/domain/entity-id';

import type { ListedNamespace } from '../application/use-cases/list-namespaces.use-case';
import type { NamespaceState } from '../domain/types/namespace-state.interface';

import { DeleteNamespaceUseCase } from '../application/use-cases/delete-namespace.use-case';
import { ListNamespacesUseCase } from '../application/use-cases/list-namespaces.use-case';
import { SaveNamespaceUseCase } from '../application/use-cases/save-namespace.use-case';
import { namespaceEtag } from '../domain/namespace-etag';
import {
	NamespaceDetailDto,
	NamespaceDetailListResponseDto,
	NamespaceListResponseDto,
	NamespaceSummaryDto,
	WriteNamespaceDto,
} from './dto/namespace.dto';

const toSummary = ({ state, canCreateProjects }: ListedNamespace): NamespaceSummaryDto => ({
	id: state.id,
	name: state.name,
	description: state.description,
	openCreation: state.openCreation,
	isDefault: state.id === defaultNamespaceId,
	canCreateProjects,
	etag: namespaceEtag(state.updatedAt),
});

const toDetail = (listed: ListedNamespace): NamespaceDetailDto => ({
	...toSummary(listed),
	members: listed.state.members.map(({ userId, role }) => ({ userId, role })),
	teams: listed.state.teams.map(({ teamId, role }) => ({ teamId, role })),
});

@ApiTags('Namespaces')
@Controller()
export class NamespacesController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listNamespaces: ListNamespacesUseCase,
		private readonly saveNamespace: SaveNamespaceUseCase,
		private readonly deleteNamespace: DeleteNamespaceUseCase,
	) {}

	@Get('namespaces')
	@ApiOperation({ summary: 'List namespaces' })
	@ApiOkResponse({ type: NamespaceListResponseDto })
	async list(): Promise<NamespaceListResponseDto> {
		const items = await this.listNamespaces.execute({
			actor: this.currentActor.getRequiredActor(),
			withAccess: false,
		});
		return { items: items.map(toSummary) };
	}

	@Get('admin/namespaces')
	@ApiOperation({ summary: 'List namespaces with who holds which role in them' })
	@ApiOkResponse({ type: NamespaceDetailListResponseDto })
	async listWithAccess(): Promise<NamespaceDetailListResponseDto> {
		const items = await this.listNamespaces.execute({
			actor: this.currentActor.getRequiredActor(),
			withAccess: true,
		});
		return { items: items.map(toDetail) };
	}

	@Post('admin/namespaces')
	@ApiOperation({ summary: 'Create a namespace' })
	@ApiCreatedResponse({ type: NamespaceDetailDto })
	async create(@Body() body: WriteNamespaceDto): Promise<NamespaceDetailDto> {
		return this.detail(await this.saveNamespace.execute(this.command(body)));
	}

	@Patch('admin/namespaces/:namespaceId')
	@ApiOperation({ summary: 'Change a namespace, including who holds a role in it' })
	@ApiHeader({ name: 'If-Match', required: true, description: 'The `etag` of the namespace.' })
	@ApiOkResponse({ type: NamespaceDetailDto })
	async update(
		@Param('namespaceId', new ParseUUIDPipe({ version: '4' })) namespaceId: string,
		@Headers('if-match') ifMatch: string | undefined,
		@Body() body: WriteNamespaceDto,
	): Promise<NamespaceDetailDto> {
		if (ifMatch === undefined) {
			throw new ApplicationError('PRECONDITION_REQUIRED', 'If-Match is required.');
		}
		return this.detail(
			await this.saveNamespace.execute({
				...this.command(body),
				namespaceId: parseEntityId(namespaceId),
				expectedEtag: ifMatch,
			}),
		);
	}

	@Delete('admin/namespaces/:namespaceId')
	@HttpCode(204)
	@ApiOperation({ summary: 'Delete an empty namespace' })
	@ApiNoContentResponse()
	async delete(
		@Param('namespaceId', new ParseUUIDPipe({ version: '4' })) namespaceId: string,
	): Promise<void> {
		await this.deleteNamespace.execute({
			actor: this.currentActor.getRequiredActor(),
			namespaceId: parseEntityId(namespaceId),
		});
	}

	/** An administrator may always create in a namespace they manage. */
	private detail(state: NamespaceState): NamespaceDetailDto {
		return toDetail({ state, canCreateProjects: true });
	}

	private command(body: WriteNamespaceDto) {
		return {
			actor: this.currentActor.getRequiredActor(),
			...(body.name === undefined ? {} : { name: body.name }),
			...(body.description === undefined ? {} : { description: body.description }),
			...(body.openCreation === undefined ? {} : { openCreation: body.openCreation }),
			...(body.members === undefined
				? {}
				: {
						members: body.members.map(({ userId, role }) => ({
							userId: parseEntityId(userId),
							role,
						})),
					}),
			...(body.teams === undefined
				? {}
				: {
						teams: body.teams.map(({ teamId, role }) => ({
							teamId: parseEntityId(teamId),
							role,
						})),
					}),
		};
	}
}
