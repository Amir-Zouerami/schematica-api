/**
 * Warning snapshot stored with an import job. It mirrors parser/linter warning semantics without
 * making the import domain depend on the OpenAPI core application layer.
 */
export interface ImportWarning {
	readonly severity: 'warning' | 'info';
	readonly category: 'structure' | 'spec' | 'style';
	readonly code: string;
	readonly message: string;
	readonly path: string;
}
