import type { ImportComponentSelection } from './import-component-selection.interface';
import type { ImportOperationSelection } from './import-operation-selection.interface';

/**
 * Optional import apply selection from the preview UI. A missing selection applies the full staged
 * document. A present selection means the user intentionally chose a subset of metadata, paths,
 * operations, or schemas to merge into the current document.
 */
export interface ImportApplySelection {
	readonly includeMetadata?: boolean;
	readonly paths?: readonly string[];
	readonly operations?: readonly ImportOperationSelection[];
	readonly schemas?: readonly string[];
	readonly components?: readonly ImportComponentSelection[];
	readonly webhooks?: readonly string[];
}
