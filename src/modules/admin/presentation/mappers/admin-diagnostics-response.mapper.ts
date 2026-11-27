import type { AdminDiagnosticsResult } from '@/modules/admin/application/types/admin-diagnostics-result.interface';

import type { AdminDiagnosticsResponseDto } from '../dto/admin-diagnostics-response.dto';

/** Keeps the admin diagnostics transport contract explicit even though the shape is already serializable. */
export function toAdminDiagnosticsResponse(
	result: AdminDiagnosticsResult,
): AdminDiagnosticsResponseDto {
	return result;
}
