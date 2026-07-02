export type ProductionReadinessSeverity = 'error' | 'warning' | 'info';

export interface ProductionReadinessCheck {
	readonly code: string;
	readonly severity: ProductionReadinessSeverity;
	readonly message: string;
	readonly remediation: string;
}

export interface ProductionReadinessReport {
	readonly ok: boolean;
	readonly strictOk: boolean;
	readonly checkedAt: string;
	readonly errorCount: number;
	readonly warningCount: number;
	readonly infoCount: number;
	readonly checks: readonly ProductionReadinessCheck[];
}
