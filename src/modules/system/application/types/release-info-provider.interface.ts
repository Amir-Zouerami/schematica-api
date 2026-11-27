import type { ReleaseDiagnostics } from '@/platform/release/types/release-diagnostics.interface';

export interface ReleaseInfoProvider {
	getDiagnostics(): ReleaseDiagnostics;
}
