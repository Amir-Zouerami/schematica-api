import type { ImportComponentSectionName } from './import-component-section-name.type';

/** One reusable OpenAPI component selected from a staged import preview. */
export interface ImportComponentSelection {
	readonly kind: ImportComponentSectionName;
	readonly name: string;
}
