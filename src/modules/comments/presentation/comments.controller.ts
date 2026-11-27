import {
	Body,
	Controller,
	Delete,
	Get,
	Inject,
	Param,
	ParseUUIDPipe,
	Patch,
	Post,
	Query,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { CreateCommentThreadUseCase } from '../application/use-cases/create-comment-thread.use-case';
import { DeleteCommentThreadUseCase } from '../application/use-cases/delete-comment-thread.use-case';
import { EditCommentThreadUseCase } from '../application/use-cases/edit-comment-thread.use-case';
import { ListCommentThreadsUseCase } from '../application/use-cases/list-comment-threads.use-case';
import { ResolveCommentThreadUseCase } from '../application/use-cases/resolve-comment-thread.use-case';
import { CommentThreadListResponseDto } from './dto/comment-thread-list-response.dto';
import { CommentThreadResponseDto } from './dto/comment-thread-response.dto';
import { CreateCommentThreadDto } from './dto/create-comment-thread.dto';
import { DeleteCommentThreadResponseDto } from './dto/delete-comment-thread-response.dto';
import { EditCommentThreadDto } from './dto/edit-comment-thread.dto';
import { ListCommentThreadsQueryDto } from './dto/list-comment-threads-query.dto';
import { ResolveCommentThreadDto } from './dto/resolve-comment-thread.dto';
import {
	toCommentThreadInput,
	toCommentThreadListResponseDto,
	toCommentThreadResponseDto,
	toDeleteCommentThreadResponseDto,
	toListCommentResource,
} from './mappers/comment-response.mapper';

/** HTTP adapter for project comment threads. */
@ApiTags('Comments')
@Controller('projects/:projectId/comments')
export class CommentsController {
	constructor(
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly listCommentThreads: ListCommentThreadsUseCase,
		private readonly createCommentThread: CreateCommentThreadUseCase,
		private readonly resolveCommentThread: ResolveCommentThreadUseCase,
		private readonly deleteCommentThread: DeleteCommentThreadUseCase,
		private readonly editCommentThread: EditCommentThreadUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: 'List project comment threads' })
	@ApiOkResponse({ type: CommentThreadListResponseDto })
	async list(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Query() query: ListCommentThreadsQueryDto,
	): Promise<CommentThreadListResponseDto> {
		const resource = toListCommentResource(query);
		const result = await this.listCommentThreads.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			includeResolved: query.includeResolved === 'true',
			...(resource === undefined ? {} : { resource }),
		});
		return toCommentThreadListResponseDto(result.items);
	}

	@Post()
	@ApiOperation({ summary: 'Create a project comment thread' })
	@ApiCreatedResponse({ type: CommentThreadResponseDto })
	async create(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Body() body: CreateCommentThreadDto,
	): Promise<CommentThreadResponseDto> {
		const result = await this.createCommentThread.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			...toCommentThreadInput(body),
		});
		return toCommentThreadResponseDto(result.thread);
	}

	@Patch(':threadId')
	@ApiOperation({ summary: 'Edit your own comment' })
	@ApiOkResponse({ type: CommentThreadResponseDto })
	async edit(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('threadId', new ParseUUIDPipe({ version: '4' })) threadId: string,
		@Body() body: EditCommentThreadDto,
	): Promise<CommentThreadResponseDto> {
		const result = await this.editCommentThread.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			threadId: parseEntityId(threadId),
			body: body.body,
		});
		return toCommentThreadResponseDto(result.thread);
	}

	@Patch(':threadId/resolution')
	@ApiOperation({ summary: 'Resolve or reopen a comment thread' })
	@ApiOkResponse({ type: CommentThreadResponseDto })
	async resolve(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('threadId', new ParseUUIDPipe({ version: '4' })) threadId: string,
		@Body() body: ResolveCommentThreadDto,
	): Promise<CommentThreadResponseDto> {
		const result = await this.resolveCommentThread.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			threadId: parseEntityId(threadId),
			resolved: body.resolved,
		});
		return toCommentThreadResponseDto(result.thread);
	}

	@Delete(':threadId')
	@ApiOperation({ summary: 'Delete a comment thread' })
	@ApiOkResponse({ type: DeleteCommentThreadResponseDto })
	async delete(
		@Param('projectId', new ParseUUIDPipe({ version: '4' })) projectId: string,
		@Param('threadId', new ParseUUIDPipe({ version: '4' })) threadId: string,
	): Promise<DeleteCommentThreadResponseDto> {
		const result = await this.deleteCommentThread.execute({
			actor: this.currentActor.getRequiredActor(),
			projectId: parseEntityId(projectId),
			threadId: parseEntityId(threadId),
		});
		return toDeleteCommentThreadResponseDto(result.deleted);
	}
}
