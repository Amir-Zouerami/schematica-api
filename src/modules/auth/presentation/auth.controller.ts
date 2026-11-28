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
	ApiNoContentResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';

import type { EmailVerification } from '@/platform/auth/types/email-verification.interface';
import type { PublicAuthUser } from '@/platform/auth/types/public-auth-user.interface';
import type { SelfServiceAccounts } from '@/platform/auth/types/self-service-accounts.interface';
import type { ApplicationLogger } from '@/platform/logger/types/application-logger.interface';
import type { CurrentActorProvider } from '@/shared/application/types/current-actor-provider.interface';

import { SignInThrottle } from '@/modules/auth/application/sign-in-throttle.service';
import { AddSampleProjectsUseCase } from '@/modules/samples/application/use-cases/add-sample-projects.use-case';
import { PublicRoute } from '@/platform/auth/public-route.decorator';
import { EMAIL_VERIFICATION, SELF_SERVICE_ACCOUNTS } from '@/platform/auth/tokens';
import { APPLICATION_LOGGER } from '@/platform/logger/application-logger.token';
import { CURRENT_ACTOR_PROVIDER } from '@/shared/application/tokens/current-actor-provider.token';
import { parseEntityId } from '@/shared/domain/entity-id';

import { AuthApiTokenCreatedResponseDto } from './dto/auth-api-token-created-response.dto';
import { AuthApiTokenListResponseDto } from './dto/auth-api-token-list-response.dto';
import { AuthApiTokenResponseDto } from './dto/auth-api-token-response.dto';
import { AuthSessionListResponseDto } from './dto/auth-session-list-response.dto';
import { AuthSessionResponseDto } from './dto/auth-session-response.dto';
import { AuthTokenResponseDto } from './dto/auth-token-response.dto';
import { AuthUserResponseDto } from './dto/auth-user-response.dto';
import { ChangePasswordRequestDto } from './dto/change-password-request.dto';
import { ChangePasswordResponseDto } from './dto/change-password-response.dto';
import { ConfirmEmailRequestDto } from './dto/confirm-email-request.dto';
import { CreateApiTokenRequestDto } from './dto/create-api-token-request.dto';
import { LoginRequestDto } from './dto/login-request.dto';
import { LogoutResponseDto } from './dto/logout-response.dto';
import { RegisterRequestDto } from './dto/register-request.dto';
import { SignUpOptionsResponseDto } from './dto/sign-up-options-response.dto';
import { UpdateCurrentUserRequestDto } from './dto/update-current-user-request.dto';
import {
	toAuthApiTokenCreatedResponseDto,
	toAuthApiTokenListResponseDto,
	toAuthApiTokenResponseDto,
	toAuthSessionListResponseDto,
	toAuthSessionResponseDto,
	toAuthTokenResponseDto,
	toAuthUserResponseDto,
} from './mappers/auth-response.mapper';

/** HTTP adapter for local self-hosted authentication. */
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
	constructor(
		@Inject(SELF_SERVICE_ACCOUNTS)
		private readonly auth: SelfServiceAccounts,
		@Inject(CURRENT_ACTOR_PROVIDER)
		private readonly currentActor: CurrentActorProvider,
		private readonly addSampleProjects: AddSampleProjectsUseCase,
		private readonly throttle: SignInThrottle,
		@Inject(EMAIL_VERIFICATION)
		private readonly verification: EmailVerification,
		@Inject(APPLICATION_LOGGER)
		private readonly logger: ApplicationLogger,
	) {}

	@PublicRoute()
	@Get('sign-up-options')
	@ApiOperation({ summary: 'Read whether someone may register' })
	@ApiOkResponse({ type: SignUpOptionsResponseDto })
	signUpOptions(): Promise<SignUpOptionsResponseDto> {
		return this.auth.signUpOptions();
	}

	@PublicRoute()
	@Post('register')
	@ApiOperation({ summary: 'Register a local user and create a bearer session' })
	@ApiCreatedResponse({ type: AuthTokenResponseDto })
	async register(@Body() body: RegisterRequestDto): Promise<AuthTokenResponseDto> {
		const result = await this.throttle.register(() => this.auth.register(body));
		await this.welcome(result.user);
		await this.askToConfirm(result.user);
		return toAuthTokenResponseDto(result);
	}

	@Post('email-verification')
	@HttpCode(204)
	@ApiOperation({ summary: 'Send a fresh link to confirm your address' })
	@ApiNoContentResponse()
	async sendVerificationLink(): Promise<void> {
		const { userId } = this.currentActor.getRequiredActor();
		await this.throttle.verificationMail(userId, () => this.verification.sendLink(userId));
	}

	@PublicRoute()
	@Post('email-verification/confirm')
	@HttpCode(204)
	@ApiOperation({ summary: 'Confirm an address with the token from its link' })
	@ApiNoContentResponse()
	async confirmEmail(@Body() body: ConfirmEmailRequestDto): Promise<void> {
		await this.verification.confirm(body.token);
	}

	@PublicRoute()
	@Post('login')
	@ApiOperation({ summary: 'Create a bearer session for a local user' })
	@ApiOkResponse({ type: AuthTokenResponseDto })
	async login(@Body() body: LoginRequestDto): Promise<AuthTokenResponseDto> {
		const result = await this.throttle.signIn(body.email, () => this.auth.login(body));
		return toAuthTokenResponseDto(result);
	}

	@PublicRoute()
	@Post('logout')
	@ApiOperation({ summary: 'Revoke the current bearer token when one is supplied' })
	@ApiOkResponse({ type: LogoutResponseDto })
	async logout(
		@Headers('authorization') authorization: string | undefined,
	): Promise<LogoutResponseDto> {
		const token = readBearerToken(authorization);
		return { revoked: token === null ? false : await this.auth.revokeBearerToken(token) };
	}

	@Get('me')
	@ApiOperation({ summary: 'Read the current authenticated user' })
	@ApiOkResponse({ type: AuthUserResponseDto })
	async me(): Promise<AuthUserResponseDto> {
		const user = await this.auth.getUser(this.currentActor.getRequiredActor());
		return toAuthUserResponseDto(user);
	}

	@Patch('me')
	@ApiOperation({ summary: 'Update the current authenticated user profile' })
	@ApiOkResponse({ type: AuthUserResponseDto })
	async updateMe(@Body() body: UpdateCurrentUserRequestDto): Promise<AuthUserResponseDto> {
		const user = await this.auth.updateCurrentUser(this.currentActor.getRequiredActor(), body);
		return toAuthUserResponseDto(user);
	}

	@Patch('password')
	@ApiOperation({
		summary: 'Change the current local-auth password and revoke bearer credentials',
	})
	@ApiOkResponse({ type: ChangePasswordResponseDto })
	async changePassword(
		@Body() body: ChangePasswordRequestDto,
	): Promise<ChangePasswordResponseDto> {
		const actor = this.currentActor.getRequiredActor();
		const result = await this.throttle.changePassword(actor.userId, () =>
			this.auth.changeCurrentPassword(actor, body),
		);
		return {
			changed: true,
			sessionsRevoked: result.sessionsRevoked,
			apiTokensRevoked: result.apiTokensRevoked,
		};
	}

	@Get('sessions')
	@ApiOperation({ summary: 'List sessions for the current authenticated user' })
	@ApiOkResponse({ type: AuthSessionListResponseDto })
	async sessions(): Promise<AuthSessionListResponseDto> {
		const sessions = await this.auth.listSessions(this.currentActor.getRequiredActor());
		return toAuthSessionListResponseDto(sessions);
	}

	@Get('api-tokens')
	@ApiOperation({ summary: 'List personal API tokens for the current authenticated user' })
	@ApiOkResponse({ type: AuthApiTokenListResponseDto })
	async apiTokens(): Promise<AuthApiTokenListResponseDto> {
		const tokens = await this.auth.listApiTokens(this.currentActor.getRequiredActor());
		return toAuthApiTokenListResponseDto(tokens);
	}

	@Post('api-tokens')
	@ApiOperation({ summary: 'Create a personal API token for automation and integrations' })
	@ApiCreatedResponse({ type: AuthApiTokenCreatedResponseDto })
	async createApiToken(
		@Body() body: CreateApiTokenRequestDto,
	): Promise<AuthApiTokenCreatedResponseDto> {
		const result = await this.auth.createApiToken(this.currentActor.getRequiredActor(), {
			name: body.name,
			...(body.expiresAt === undefined ? {} : { expiresAt: body.expiresAt }),
		});
		return toAuthApiTokenCreatedResponseDto(result);
	}

	@Delete('api-tokens/:apiTokenId')
	@ApiOperation({ summary: 'Revoke one personal API token owned by the current user' })
	@ApiOkResponse({ type: AuthApiTokenResponseDto })
	async revokeApiToken(
		@Param('apiTokenId', new ParseUUIDPipe({ version: '4' })) apiTokenId: string,
	): Promise<AuthApiTokenResponseDto> {
		const token = await this.auth.revokeApiToken(
			this.currentActor.getRequiredActor(),
			parseEntityId(apiTokenId),
		);
		return toAuthApiTokenResponseDto(token);
	}

	@Delete('sessions/:sessionId')
	@ApiOperation({ summary: 'Revoke one session owned by the current user' })
	@ApiOkResponse({ type: AuthSessionResponseDto })
	async revokeSession(
		@Param('sessionId', new ParseUUIDPipe({ version: '4' })) sessionId: string,
	): Promise<AuthSessionResponseDto> {
		const session = await this.auth.revokeSession(
			this.currentActor.getRequiredActor(),
			parseEntityId(sessionId),
		);
		return toAuthSessionResponseDto(session);
	}

	/** The account exists whether or not the mail goes out; a new link can be asked for. */
	private async askToConfirm(user: PublicAuthUser): Promise<void> {
		if (user.emailVerified || !this.verification.canSend) return;
		try {
			await this.verification.sendLink(user.id);
		} catch (error) {
			this.logger.error('A confirmation link could not be sent to a new account.', {
				userId: user.id,
				reason: error instanceof Error ? error.message : String(error),
			});
		}
	}

	/** The account already exists here, so a failing sample must not fail the registration. */
	private async welcome(user: PublicAuthUser): Promise<void> {
		try {
			await this.addSampleProjects.execute({
				userId: user.id,
				displayName: user.displayName,
				email: user.email,
				systemRole: user.systemRole,
				source: 'local-session',
			});
		} catch (error) {
			this.logger.error('Sample projects could not be added to a new account.', {
				userId: user.id,
				reason: error instanceof Error ? error.message : String(error),
			});
		}
	}
}

function readBearerToken(authorization: string | undefined): string | null {
	if (!authorization) return null;
	const match = /^Bearer\s+(.+)$/iu.exec(authorization.trim());
	return match?.[1]?.trim() || null;
}
