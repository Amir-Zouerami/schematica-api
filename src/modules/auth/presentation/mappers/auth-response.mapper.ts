import type { LocalAuthApiTokenResult } from '@/platform/auth/types/local-auth-api-token-result.interface';
import type { LocalAuthSessionResult } from '@/platform/auth/types/local-auth-session-result.interface';
import type { PublicAuthApiToken } from '@/platform/auth/types/public-auth-api-token.interface';
import type { PublicAuthSession } from '@/platform/auth/types/public-auth-session.interface';
import type { PublicAuthUser } from '@/platform/auth/types/public-auth-user.interface';

import type { AuthApiTokenCreatedResponseDto } from '../dto/auth-api-token-created-response.dto';
import type { AuthApiTokenListResponseDto } from '../dto/auth-api-token-list-response.dto';
import type { AuthApiTokenResponseDto } from '../dto/auth-api-token-response.dto';
import type { AuthSessionListResponseDto } from '../dto/auth-session-list-response.dto';
import type { AuthSessionResponseDto } from '../dto/auth-session-response.dto';
import type { AuthTokenResponseDto } from '../dto/auth-token-response.dto';
import type { AuthUserResponseDto } from '../dto/auth-user-response.dto';

export function toAuthApiTokenResponseDto(apiToken: PublicAuthApiToken): AuthApiTokenResponseDto {
	return {
		id: apiToken.id,
		userId: apiToken.userId,
		name: apiToken.name,
		createdAt: apiToken.createdAt,
		expiresAt: apiToken.expiresAt,
		lastUsedAt: apiToken.lastUsedAt,
		revokedAt: apiToken.revokedAt,
		active: apiToken.active,
	};
}

export function toAuthApiTokenCreatedResponseDto(
	result: LocalAuthApiTokenResult,
): AuthApiTokenCreatedResponseDto {
	return {
		accessToken: result.accessToken,
		tokenType: result.tokenType,
		apiToken: toAuthApiTokenResponseDto(result.apiToken),
	};
}

export function toAuthApiTokenListResponseDto(
	apiTokens: readonly PublicAuthApiToken[],
): AuthApiTokenListResponseDto {
	return { apiTokens: apiTokens.map(toAuthApiTokenResponseDto) };
}

export function toAuthUserResponseDto(user: PublicAuthUser): AuthUserResponseDto {
	return {
		id: user.id,
		email: user.email,
		displayName: user.displayName,
		status: user.status,
		systemRole: user.systemRole,
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
		lastLoginAt: user.lastLoginAt,
		emailVerified: user.emailVerified,
	};
}

export function toAuthTokenResponseDto(result: LocalAuthSessionResult): AuthTokenResponseDto {
	return {
		accessToken: result.accessToken,
		tokenType: 'Bearer',
		expiresAt: result.expiresAt,
		sessionId: result.sessionId,
		user: toAuthUserResponseDto(result.user),
	};
}

export function toAuthSessionResponseDto(session: PublicAuthSession): AuthSessionResponseDto {
	return {
		id: session.id,
		userId: session.userId,
		createdAt: session.createdAt,
		expiresAt: session.expiresAt,
		lastUsedAt: session.lastUsedAt,
		revokedAt: session.revokedAt,
		active: session.active,
	};
}

export function toAuthSessionListResponseDto(
	sessions: readonly PublicAuthSession[],
): AuthSessionListResponseDto {
	return { sessions: sessions.map(toAuthSessionResponseDto) };
}
