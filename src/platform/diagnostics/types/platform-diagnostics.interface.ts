import type { AuthDiagnostics } from '@/platform/auth/types/auth-diagnostics.interface';
import type { ValidationPolicy } from '@/platform/config/env.schema';
import type { DatabaseDiagnostics } from '@/platform/database/types/database-diagnostics.interface';
import type { FrontendAssetsDiagnostics } from '@/platform/frontend/types/frontend-assets-diagnostics.interface';
import type { LoggingDiagnostics } from '@/platform/logger/types/logging-diagnostics.interface';
import type { JsonStoreDiagnostics } from '@/platform/persistence/types/json-store-diagnostics.interface';
import type { ReleaseDiagnostics } from '@/platform/release/types/release-diagnostics.interface';
import type { RuntimeDiagnostics } from '@/platform/runtime/types/runtime-diagnostics.interface';
import type { StorageDiagnostics } from '@/platform/storage/types/storage-diagnostics.interface';

export interface PlatformDiagnostics {
	readonly application: {
		readonly name: string;
		readonly version: string;
		readonly nodeEnv: string;
		readonly publicUrl: string;
	};
	readonly api: {
		readonly routePrefix: string;
		readonly docsEnabled: boolean;
		readonly docsPath: string | null;
		readonly docsJsonPath: string | null;
	};
	readonly auth: AuthDiagnostics;
	readonly database: DatabaseDiagnostics;
	readonly validation: {
		readonly policy: ValidationPolicy;
	};
	readonly logging: LoggingDiagnostics;
	readonly runtime: RuntimeDiagnostics;
	readonly release: ReleaseDiagnostics;
	readonly frontend: FrontendAssetsDiagnostics;
	readonly storage: StorageDiagnostics;
	readonly persistence: JsonStoreDiagnostics;
}
