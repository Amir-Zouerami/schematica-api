import type { SampleProject } from '@/modules/samples/domain/sample-project.interface';

export interface SampleProjectCatalog {
	/** In the order the projects should be created. */
	list(): readonly SampleProject[];
}
