import { Inject, Injectable } from '@nestjs/common';

import type { AuthDiagnosticsProvider } from '@/platform/auth/types/auth-diagnostics-provider.interface';
import type { BearerTokenResolver } from '@/platform/auth/types/bearer-token-resolver.interface';
import type { ExternalAccountSessions } from '@/platform/auth/types/external-account-sessions.interface';
import type { SelfServiceAccounts } from '@/platform/auth/types/self-service-accounts.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { ProvenEmailAddresses } from '@/shared/application/types/proven-email-addresses.interface';
import type { SignUpPolicy } from '@/shared/application/types/sign-up-policy.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplicationError } from '@/shared/application/application-error';
import { CLOCK } from '@/shared/application/tokens/clock.token';
import { SIGN_UP_POLICY } from '@/shared/application/tokens/sign-up-policy.token';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';
import { createEntityId } from '@/shared/domain/entity-id';

import type { AuthCredentialMaintenanceResult } from './types/auth-credential-maintenance-result.interface';
import type { AuthDiagnostics } from './types/auth-diagnostics.interface';
import type { ChangeCurrentAuthPasswordResult } from './types/change-current-auth-password-result.interface';
import type { ChangeCurrentAuthPasswordInput } from './types/change-current-auth-password.input';
import type { LocalAuthApiTokenResult } from './types/local-auth-api-token-result.interface';
import type { LocalAuthApiTokenState } from './types/local-auth-api-token-state.interface';
import type {
	LocalAuthApiTokenRepository,
	LocalAuthSessionRepository,
	LocalAuthUserRepository,
} from './types/local-auth-repository.interface';
import type { LocalAuthSessionResult } from './types/local-auth-session-result.interface';
import type { LocalAuthSessionState } from './types/local-auth-session-state.interface';
import type { LocalAuthSystemRole } from './types/local-auth-system-role.type';
import type {
	LocalAuthUserState,
	LocalAuthUserStatus,
} from './types/local-auth-user-state.interface';
import type { PublicAuthApiToken } from './types/public-auth-api-token.interface';
import type { PublicAuthSession } from './types/public-auth-session.interface';
import type { PublicAuthUser } from './types/public-auth-user.interface';
import type { SignUpOptions } from './types/sign-up-options.interface';
import type { UpdateCurrentAuthUserInput } from './types/update-current-auth-user.input';

import { EnvService } from '../config/env.service';
import { PasswordHasherService } from './crypto/password-hasher.service';
import { SessionTokenService } from './crypto/session-token.service';
import {
	LOCAL_AUTH_API_TOKEN_REPOSITORY,
	LOCAL_AUTH_SESSION_REPOSITORY,
	LOCAL_AUTH_USER_REPOSITORY,
} from './tokens';

/** Stands in for the stored password of an account that does not exist. Nothing matches it. */
const absentAccount = { salt: '0'.repeat(32), hash: '0'.repeat(128) };

/**
 * Local username/password authentication service for self-hosted alpha deployments. It deliberately
 * exposes actors and public user/session DTO data, not persistence records with password material.
 */
@Injectable()
export class LocalAuthService
	implements
		SelfServiceAccounts,
		BearerTokenResolver,
		ExternalAccountSessions,
		AuthDiagnosticsProvider,
		ProvenEmailAddresses
{
	constructor(
		private readonly env: EnvService,
		private readonly passwordHasher: PasswordHasherService,
		private readonly tokens: SessionTokenService,
		@Inject(LOCAL_AUTH_USER_REPOSITORY)
		private readonly users: LocalAuthUserRepository,
		@Inject(LOCAL_AUTH_SESSION_REPOSITORY)
		private readonly sessions: LocalAuthSessionRepository,
		@Inject(LOCAL_AUTH_API_TOKEN_REPOSITORY)
		private readonly apiTokens: LocalAuthApiTokenRepository,
		@Inject(CLOCK)
		private readonly clock: Clock,
		@Inject(TRANSACTION_MANAGER)
		private readonly transactions: TransactionManager,
		@Inject(SIGN_UP_POLICY)
		private readonly signUp: SignUpPolicy,
	) {}

	async hasAccounts(): Promise<boolean> {
		return this.users.hasAny();
	}

	/** The first account can always be made: it is how an instance gets its administrator. */
	async signUpOptions(): Promise<SignUpOptions> {
		const firstAccount = !(await this.hasAccounts());
		return { password: firstAccount || (await this.signUp.current()).password, firstAccount };
	}

	async register(input: {
		readonly email: string;
		readonly displayName: string;
		readonly password: string;
	}): Promise<LocalAuthSessionResult> {
		const email = normalizeEmail(input.email);
		this.assertPasswordPolicy(input.password);
		// Hashing is deliberately slow, so it happens before the write lock is taken.
		const password = await this.passwordHasher.hashPassword(input.password);

		return this.transactions.withTransaction(
			async () => {
				// Asked inside the transaction, so two first registrations cannot both be the first.
				const options = await this.signUpOptions();
				if (!options.password) {
					throw new ApplicationError(
						'FORBIDDEN',
						'Registration is closed. Ask an administrator for an account.',
					);
				}
				if ((await this.users.findByEmail(email)) !== null) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'A user with this email already exists.',
					);
				}

				const now = this.timestamp();
				const user: LocalAuthUserState = {
					id: createEntityId(),
					email,
					displayName: normalizeDisplayName(input.displayName),
					passwordHash: password.hash,
					passwordSalt: password.salt,
					status: 'active',
					systemRole: options.firstAccount ? 'admin' : 'member',
					createdAt: now,
					updatedAt: now,
					lastLoginAt: now,
					// Whoever set the server up is taken at their word; anyone else has to show it.
					...(options.firstAccount ? { emailVerifiedAt: now } : {}),
				};
				await this.users.save(user);
				return this.createSession(user, now);
			},
			{ label: 'auth.register' },
		);
	}

	async login(input: {
		readonly email: string;
		readonly password: string;
	}): Promise<LocalAuthSessionResult> {
		const found = await this.users.findByEmail(input.email);
		const user = found?.status === 'active' ? found : null;
		// Checked even without an account, so the time taken does not tell which addresses exist.
		const passwordMatches = await this.passwordHasher.verifyPassword(
			input.password,
			user?.passwordSalt ?? absentAccount.salt,
			user?.passwordHash ?? absentAccount.hash,
		);
		if (user === null || !passwordMatches) {
			throw new ApplicationError('UNAUTHORIZED', 'Invalid email or password.');
		}

		return this.transactions.withTransaction(
			async () => {
				const current = await this.requireUnchanged(user, 'Invalid email or password.');
				const now = this.timestamp();
				await this.users.recordLogin(current.id, now);
				return this.createSession({ ...current, lastLoginAt: now, updatedAt: now }, now);
			},
			{ label: 'auth.login' },
		);
	}

	/** A session for someone another system has already identified. Null if they may not sign in. */
	async openSession(userId: EntityId): Promise<LocalAuthSessionResult | null> {
		const user = await this.users.findById(userId);
		if (user === null || user.status !== 'active') return null;
		const now = this.timestamp();
		await this.users.recordLogin(user.id, now);
		return this.createSession({ ...user, lastLoginAt: now, updatedAt: now }, now);
	}

	async resolveBearerToken(token: string): Promise<AuthenticatedActor | null> {
		const now = this.timestamp();
		const tokenHash = this.tokens.hash(token);
		const session = await this.sessions.findByTokenHash(tokenHash);
		if (session !== null && isSessionActive(session, now)) {
			const user = await this.users.findById(session.userId);
			if (user === null || user.status !== 'active') return null;
			await this.sessions.touch(session.id, now);
			return toActor(user, 'local-session');
		}

		const apiToken = await this.apiTokens.findByTokenHash(tokenHash);
		if (apiToken === null || !isApiTokenActive(apiToken, now)) return null;
		const user = await this.users.findById(apiToken.userId);
		if (user === null || user.status !== 'active') return null;
		await this.apiTokens.touch(apiToken.id, now);
		return toActor(user, 'local-api-token');
	}

	async listUsers(): Promise<readonly PublicAuthUser[]> {
		const users = await this.users.list();
		return users.map(toPublicUser).sort((left, right) => left.email.localeCompare(right.email));
	}

	async updateUserAdministration(input: {
		readonly actor: AuthenticatedActor;
		readonly userId: EntityId;
		readonly status?: LocalAuthUserStatus;
		readonly systemRole?: LocalAuthSystemRole;
		readonly displayName?: string;
		/** Confirms the address on the person's behalf. It cannot be unconfirmed. */
		readonly emailVerified?: true;
	}): Promise<PublicAuthUser> {
		return this.transactions.withTransaction(
			async () => {
				const target = await this.users.findById(input.userId);
				if (target === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'User was not found.');
				}

				const nextStatus = input.status ?? target.status;
				const nextSystemRole = input.systemRole ?? normalizeSystemRole(target.systemRole);
				await this.assertAdminInvariantIsPreserved(target.id, nextStatus, nextSystemRole);

				const now = this.timestamp();
				const updated: LocalAuthUserState = {
					...target,
					status: nextStatus,
					systemRole: nextSystemRole,
					...(input.displayName === undefined
						? {}
						: { displayName: normalizeDisplayName(input.displayName) }),
					...(input.emailVerified === true
						? { emailVerifiedAt: target.emailVerifiedAt ?? now }
						: {}),
					updatedAt: now,
				};
				await this.users.save(updated);

				if (nextStatus === 'disabled') {
					await Promise.all([
						this.sessions.revokeByUserId(target.id, now),
						this.apiTokens.revokeByUserId(target.id, now),
					]);
				}

				return toPublicUser(updated);
			},
			{ label: 'auth.administer_user' },
		);
	}

	/** An account made for someone by an administrator, who tells them the password. */
	async createUser(input: {
		readonly email: string;
		readonly displayName: string;
		readonly password: string;
		readonly systemRole: LocalAuthSystemRole;
	}): Promise<PublicAuthUser> {
		const email = normalizeEmail(input.email);
		this.assertPasswordPolicy(input.password);
		const password = await this.passwordHasher.hashPassword(input.password);

		return this.transactions.withTransaction(
			async () => {
				if ((await this.users.findByEmail(email)) !== null) {
					throw new ApplicationError(
						'RESOURCE_CONFLICT',
						'A user with this email already exists.',
					);
				}
				const now = this.timestamp();
				const user: LocalAuthUserState = {
					id: createEntityId(),
					email,
					displayName: normalizeDisplayName(input.displayName),
					passwordHash: password.hash,
					passwordSalt: password.salt,
					status: 'active',
					systemRole: input.systemRole,
					createdAt: now,
					updatedAt: now,
					lastLoginAt: null,
					// An administrator, or the identity provider, vouches for the address.
					emailVerifiedAt: now,
				};
				await this.users.save(user);
				return toPublicUser(user);
			},
			{ label: 'auth.create_user' },
		);
	}

	/** Replaces a forgotten password and signs the person out everywhere. */
	async resetPassword(userId: EntityId, newPassword: string): Promise<PublicAuthUser> {
		this.assertPasswordPolicy(newPassword);
		const password = await this.passwordHasher.hashPassword(newPassword);

		return this.transactions.withTransaction(
			async () => {
				const user = await this.users.findById(userId);
				if (user === null) {
					throw new ApplicationError('RESOURCE_NOT_FOUND', 'User was not found.');
				}
				const now = this.timestamp();
				const updated: LocalAuthUserState = {
					...user,
					passwordHash: password.hash,
					passwordSalt: password.salt,
					updatedAt: now,
				};
				await this.users.save(updated);
				await Promise.all([
					this.sessions.revokeByUserId(userId, now),
					this.apiTokens.revokeByUserId(userId, now),
				]);
				return toPublicUser(updated);
			},
			{ label: 'auth.reset_password' },
		);
	}

	async pruneInactiveCredentials(): Promise<AuthCredentialMaintenanceResult> {
		const now = this.timestamp();
		const sessionsDeletedCount = await this.sessions.deleteInactive(now);
		const apiTokensDeletedCount = await this.apiTokens.deleteInactive(now);
		return {
			sessionsDeletedCount,
			apiTokensDeletedCount,
			deletedCount: sessionsDeletedCount + apiTokensDeletedCount,
		};
	}

	async pruneInactiveSessions(): Promise<number> {
		return this.sessions.deleteInactive(this.timestamp());
	}

	async findProvenAddress(userId: EntityId): Promise<string | null> {
		const user = await this.users.findById(userId);
		return user?.emailVerifiedAt === undefined ? null : user.email;
	}

	async findUser(userId: string): Promise<PublicAuthUser | null> {
		const user = await this.users.findById(userId as EntityId);
		return user === null ? null : toPublicUser(user);
	}

	async getUser(actor: AuthenticatedActor): Promise<PublicAuthUser> {
		const user = await this.users.findById(actor.userId);
		if (user === null) {
			return {
				id: actor.userId,
				email: actor.email ?? '',
				displayName: actor.displayName,
				status: 'active',
				systemRole: actor.systemRole,
				createdAt: new Date(0).toISOString(),
				updatedAt: new Date(0).toISOString(),
				lastLoginAt: null,
				hasPicture: false,
				emailVerified: false,
			};
		}
		return toPublicUser(user);
	}

	async updateCurrentUser(
		actor: AuthenticatedActor,
		input: UpdateCurrentAuthUserInput,
	): Promise<PublicAuthUser> {
		return this.transactions.withTransaction(
			async () => {
				const user = await this.users.findById(actor.userId);
				if (user === null || user.status !== 'active') {
					throw new ApplicationError('UNAUTHORIZED', 'Authentication is required.');
				}

				const now = this.timestamp();
				const updated: LocalAuthUserState = {
					...user,
					displayName: normalizeDisplayName(input.displayName),
					updatedAt: now,
				};
				await this.users.save(updated);
				return toPublicUser(updated);
			},
			{ label: 'auth.update_current_user' },
		);
	}

	async changeCurrentPassword(
		actor: AuthenticatedActor,
		input: ChangeCurrentAuthPasswordInput,
	): Promise<ChangeCurrentAuthPasswordResult> {
		const user = await this.users.findById(actor.userId);
		if (user === null || user.status !== 'active') {
			throw new ApplicationError('UNAUTHORIZED', 'Authentication is required.');
		}

		const passwordMatches = await this.passwordHasher.verifyPassword(
			input.currentPassword,
			user.passwordSalt,
			user.passwordHash,
		);
		if (!passwordMatches) {
			throw new ApplicationError('VALIDATION_FAILED', 'Current password is incorrect.');
		}

		this.assertPasswordPolicy(input.newPassword);
		const password = await this.passwordHasher.hashPassword(input.newPassword);
		return this.transactions.withTransaction(
			async () => {
				const current = await this.requireUnchanged(user, 'Authentication is required.');
				const now = this.timestamp();
				await this.users.save({
					...current,
					passwordHash: password.hash,
					passwordSalt: password.salt,
					updatedAt: now,
				});

				const [sessionsRevoked, apiTokensRevoked] = await Promise.all([
					this.sessions.revokeByUserId(user.id, now),
					this.apiTokens.revokeByUserId(user.id, now),
				]);

				return { sessionsRevoked, apiTokensRevoked };
			},
			{ label: 'auth.change_password' },
		);
	}

	async listSessions(actor: AuthenticatedActor): Promise<readonly PublicAuthSession[]> {
		const now = this.timestamp();
		const sessions = await this.sessions.listByUserId(actor.userId);
		return sessions.map((session) => toPublicSession(session, now));
	}

	async revokeSession(
		actor: AuthenticatedActor,
		sessionId: EntityId,
	): Promise<PublicAuthSession> {
		const session = await this.sessions.findById(sessionId);
		if (session === null || session.userId !== actor.userId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Session was not found.');
		}
		const now = this.timestamp();
		const revoked: LocalAuthSessionState = {
			...session,
			revokedAt: session.revokedAt ?? now,
			lastUsedAt: now,
		};
		await this.sessions.save(revoked);
		return toPublicSession(revoked, now);
	}

	async revokeBearerToken(token: string): Promise<boolean> {
		const tokenHash = this.tokens.hash(token);
		const session = await this.sessions.findByTokenHash(tokenHash);
		if (session !== null) {
			const now = this.timestamp();
			await this.sessions.save({
				...session,
				revokedAt: session.revokedAt ?? now,
				lastUsedAt: now,
			});
			return true;
		}

		const apiToken = await this.apiTokens.findByTokenHash(tokenHash);
		if (apiToken === null) return false;
		const now = this.timestamp();
		await this.apiTokens.save({
			...apiToken,
			revokedAt: apiToken.revokedAt ?? now,
		});
		return true;
	}

	async createApiToken(
		actor: AuthenticatedActor,
		input: { readonly name: string; readonly expiresAt?: string | null },
	): Promise<LocalAuthApiTokenResult> {
		// Inside one transaction, so an account being deactivated cannot be handed a new token.
		return this.transactions.withTransaction(
			async () => {
				const user = await this.users.findById(actor.userId);
				if (user === null || user.status !== 'active') {
					throw new ApplicationError('UNAUTHORIZED', 'Authentication is required.');
				}

				const now = this.timestamp();
				const name = normalizeApiTokenName(input.name);
				const expiresAt = normalizeApiTokenExpiry(input.expiresAt ?? null, now);
				const rawToken = `schematica_pat_${this.tokens.issue().token}`;
				const apiToken: LocalAuthApiTokenState = {
					id: createEntityId(),
					userId: actor.userId,
					name,
					tokenHash: this.tokens.hash(rawToken),
					createdAt: now,
					expiresAt,
					lastUsedAt: null,
					revokedAt: null,
				};
				await this.apiTokens.save(apiToken);

				return {
					apiToken: toPublicApiToken(apiToken, now),
					accessToken: rawToken,
					tokenType: 'Bearer',
				};
			},
			{ label: 'auth.create_api_token' },
		);
	}

	async listApiTokens(actor: AuthenticatedActor): Promise<readonly PublicAuthApiToken[]> {
		const now = this.timestamp();
		const tokens = await this.apiTokens.listByUserId(actor.userId);
		return tokens.map((token) => toPublicApiToken(token, now));
	}

	async revokeApiToken(
		actor: AuthenticatedActor,
		apiTokenId: EntityId,
	): Promise<PublicAuthApiToken> {
		const apiToken = await this.apiTokens.findById(apiTokenId);
		if (apiToken === null || apiToken.userId !== actor.userId) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'API token was not found.');
		}

		const now = this.timestamp();
		const revoked: LocalAuthApiTokenState = {
			...apiToken,
			revokedAt: apiToken.revokedAt ?? now,
		};
		await this.apiTokens.save(revoked);
		return toPublicApiToken(revoked, now);
	}

	async getDiagnostics(): Promise<AuthDiagnostics> {
		const now = this.timestamp();
		const [
			users,
			activeSessions,
			inactiveSessionCount,
			activeApiTokens,
			inactiveApiTokenCount,
		] = await Promise.all([
			this.users.list(),
			this.sessions.listActive(now),
			this.sessions.countInactive(now),
			this.apiTokens.listActive(now),
			this.apiTokens.countInactive(now),
		]);
		return {
			mode: this.env.authMode,
			allowDevelopmentHeaders: this.env.authAllowDevelopmentHeaders,
			sessionTtlSeconds: this.env.authSessionTtlSeconds,
			userCount: users.length,
			adminUserCount: users.filter((user) => normalizeSystemRole(user.systemRole) === 'admin')
				.length,
			activeSessionCount: activeSessions.length,
			inactiveSessionCount,
			activeApiTokenCount: activeApiTokens.length,
			inactiveApiTokenCount,
		};
	}

	/**
	 * The account as it is now, refused if it was deactivated or its password replaced while the
	 * old one was being checked. Checking is slow, so it cannot happen inside the transaction.
	 */
	private async requireUnchanged(
		checked: LocalAuthUserState,
		refusal: string,
	): Promise<LocalAuthUserState> {
		const current = await this.users.findById(checked.id);
		if (
			current === null ||
			current.status !== 'active' ||
			current.passwordHash !== checked.passwordHash
		) {
			throw new ApplicationError('UNAUTHORIZED', refusal);
		}
		return current;
	}

	private async createSession(
		user: LocalAuthUserState,
		now: string,
	): Promise<LocalAuthSessionResult> {
		const issued = this.tokens.issue();
		const expiresAt = new Date(
			Date.parse(now) + this.env.authSessionTtlSeconds * 1000,
		).toISOString();
		const session: LocalAuthSessionState = {
			id: createEntityId(),
			userId: user.id,
			tokenHash: issued.tokenHash,
			createdAt: now,
			expiresAt,
			lastUsedAt: now,
			revokedAt: null,
		};
		await this.sessions.save(session);
		return {
			accessToken: issued.token,
			expiresAt,
			sessionId: session.id,
			user: toPublicUser(user),
		};
	}

	private assertPasswordPolicy(password: string): void {
		if (password.length < 10) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Password must be at least 10 characters long.',
			);
		}
	}

	private async assertAdminInvariantIsPreserved(
		targetUserId: EntityId,
		nextStatus: LocalAuthUserStatus,
		nextSystemRole: LocalAuthSystemRole,
	): Promise<void> {
		const users = await this.users.list();
		const activeAdminCountAfterChange = users.filter((user) => {
			if (user.id === targetUserId) {
				return nextStatus === 'active' && nextSystemRole === 'admin';
			}
			return user.status === 'active' && normalizeSystemRole(user.systemRole) === 'admin';
		}).length;

		if (activeAdminCountAfterChange < 1) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'At least one active admin user is required.',
			);
		}
	}

	private timestamp(): string {
		return this.clock.now().toISOString();
	}
}

function normalizeEmail(email: string): string {
	const normalized = email.trim().toLowerCase();
	if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
		throw new ApplicationError('VALIDATION_FAILED', 'Email address is invalid.');
	}
	return normalized;
}

function normalizeDisplayName(displayName: string): string {
	const normalized = displayName.trim();
	if (normalized.length < 1 || normalized.length > 120) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'Display name must be between 1 and 120 characters long.',
		);
	}
	return normalized;
}

function isSessionActive(session: LocalAuthSessionState, now: string): boolean {
	return session.revokedAt === null && session.expiresAt > now;
}

function toActor(
	user: LocalAuthUserState,
	source: AuthenticatedActor['source'],
): AuthenticatedActor {
	return {
		userId: user.id,
		displayName: user.displayName,
		email: user.email,
		systemRole: normalizeSystemRole(user.systemRole),
		source,
	};
}

function toPublicUser(user: LocalAuthUserState): PublicAuthUser {
	return {
		id: user.id,
		email: user.email,
		displayName: user.displayName,
		status: user.status,
		systemRole: normalizeSystemRole(user.systemRole),
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
		lastLoginAt: user.lastLoginAt,
		hasPicture: user.pictureKey !== undefined,
		emailVerified: user.emailVerifiedAt !== undefined,
	};
}

function toPublicApiToken(token: LocalAuthApiTokenState, now: string): PublicAuthApiToken {
	return {
		id: token.id,
		userId: token.userId,
		name: token.name,
		createdAt: token.createdAt,
		expiresAt: token.expiresAt,
		lastUsedAt: token.lastUsedAt,
		revokedAt: token.revokedAt,
		active: isApiTokenActive(token, now),
	};
}

function normalizeApiTokenName(name: string): string {
	const normalized = name.trim();
	if (normalized.length < 1 || normalized.length > 80) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'API token name must be between 1 and 80 characters long.',
		);
	}
	return normalized;
}

function normalizeApiTokenExpiry(expiresAt: string | null, now: string): string | null {
	if (expiresAt === null) return null;
	const parsed = Date.parse(expiresAt);
	if (Number.isNaN(parsed)) {
		throw new ApplicationError(
			'VALIDATION_FAILED',
			'API token expiry must be a valid ISO date.',
		);
	}
	if (parsed <= Date.parse(now)) {
		throw new ApplicationError('VALIDATION_FAILED', 'API token expiry must be in the future.');
	}
	return new Date(parsed).toISOString();
}

function isApiTokenActive(token: LocalAuthApiTokenState, now: string): boolean {
	return token.revokedAt === null && (token.expiresAt === null || token.expiresAt > now);
}

function toPublicSession(session: LocalAuthSessionState, now: string): PublicAuthSession {
	return {
		id: session.id,
		userId: session.userId,
		createdAt: session.createdAt,
		expiresAt: session.expiresAt,
		lastUsedAt: session.lastUsedAt,
		revokedAt: session.revokedAt,
		active: isSessionActive(session, now),
	};
}

function normalizeSystemRole(role: LocalAuthSystemRole | undefined): LocalAuthSystemRole {
	return role ?? 'member';
}
