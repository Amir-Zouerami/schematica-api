import type { PlatformDiagnostics } from '@/platform/diagnostics/types/platform-diagnostics.interface';

import type { CollaborationDiagnostics } from '../collaboration/application/types/collaboration-results';

export interface DiagnosticsResponse extends PlatformDiagnostics {
	readonly collaboration: CollaborationDiagnostics;
}
