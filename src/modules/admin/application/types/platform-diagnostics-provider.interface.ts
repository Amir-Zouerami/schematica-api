import type { PlatformDiagnostics } from '@/platform/diagnostics/types/platform-diagnostics.interface';

export interface PlatformDiagnosticsProvider {
	getDiagnostics(): Promise<PlatformDiagnostics>;
}
