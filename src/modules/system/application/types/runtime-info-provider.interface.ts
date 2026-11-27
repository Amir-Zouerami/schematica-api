import type { RuntimeDiagnostics } from '@/platform/runtime/types/runtime-diagnostics.interface';

export interface RuntimeInfoProvider {
	getDiagnostics(): RuntimeDiagnostics;
}
