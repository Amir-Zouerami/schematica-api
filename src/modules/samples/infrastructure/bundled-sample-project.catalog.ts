import { Injectable } from '@nestjs/common';

import type { SampleProjectCatalog } from '@/modules/samples/application/types/sample-project-catalog.interface';
import type { SampleProject } from '@/modules/samples/domain/sample-project.interface';

import scalarGalaxy from './assets/scalar-galaxy.openapi.json';
import swaggerPetstore from './assets/swagger-petstore.openapi.json';

/** The documents shipped with Schematica. Their licenses are in THIRD_PARTY_NOTICES.md. */
const samples: readonly SampleProject[] = [
	{
		name: 'Swagger Petstore (sample)',
		description: 'The classic OpenAPI 3.0 example, with many endpoints. Apache 2.0 license.',
		content: JSON.stringify(swaggerPetstore),
	},
	{
		name: 'Scalar Galaxy (sample)',
		description:
			'An OpenAPI 3.1 tour: security schemes, webhooks, callbacks and examples. MIT license.',
		content: JSON.stringify(scalarGalaxy),
	},
];

@Injectable()
export class BundledSampleProjectCatalog implements SampleProjectCatalog {
	list(): readonly SampleProject[] {
		return samples;
	}
}
