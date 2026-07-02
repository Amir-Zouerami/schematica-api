/**
 * Controls how collection-oriented exporters group generated requests. OpenAPI itself is not grouped
 * this way, but Postman and Insomnia users expect a choice between a flat list and tag folders.
 */
export type ExportGrouping = 'none' | 'tag';
