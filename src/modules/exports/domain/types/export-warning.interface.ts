/**
 * Non-fatal export warning. Exporters use warnings when a target format cannot represent an
 * OpenAPI concept exactly, instead of silently discarding important documentation context.
 */
export interface ExportWarning {
	readonly code: string;
	readonly message: string;
	readonly path?: string;
}
