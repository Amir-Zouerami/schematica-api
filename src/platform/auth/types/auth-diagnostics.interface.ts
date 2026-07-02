import type { AuthMode } from './auth-mode.type';

export interface AuthDiagnostics {
	readonly mode: AuthMode;
	readonly allowDevelopmentHeaders: boolean;
	readonly sessionTtlSeconds: number;
	readonly userCount: number;
	readonly adminUserCount: number;
	readonly activeSessionCount: number;
	readonly inactiveSessionCount: number;
	readonly activeApiTokenCount: number;
	readonly inactiveApiTokenCount: number;
}
