import type { AuthDiagnostics } from './auth-diagnostics.interface';

export interface AuthDiagnosticsProvider {
	getDiagnostics(): Promise<AuthDiagnostics>;
}
