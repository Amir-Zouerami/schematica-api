import { Resolver } from '@stoplight/spectral-ref-resolver';

const externalReferenceSchemes = ['file', 'http', 'https'] as const;

/**
 * Resolver that only follows references inside the document itself. Imported specifications are
 * untrusted, so a `$ref` must never make the server fetch a URL or read a path chosen by the uploader.
 * Refused references surface as ordinary `invalid-ref` findings instead of failing the whole run.
 */
export function createLocalOnlyReferenceResolver(): Resolver {
	const refuse = {
		resolve: (): Promise<never> =>
			Promise.reject(new Error('External references are not supported.')),
	};

	return new Resolver({
		resolvers: Object.fromEntries(externalReferenceSchemes.map((scheme) => [scheme, refuse])),
	});
}
