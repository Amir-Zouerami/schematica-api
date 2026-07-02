/**
 * Identifies a single operation selected for export. Paths are stored exactly as OpenAPI paths so
 * Persian/Unicode and templated path names remain lossless across HTTP DTOs and exporter plugins.
 */
export interface ExportSelectedOperationState {
	readonly path: string;
	readonly method: string;
}
