import type { ProvenEmailAddresses } from '@/shared/application/types/proven-email-addresses.interface';

/** Everyone in these tests has confirmed this address. */
export const provenAddress = (address: string): ProvenEmailAddresses => ({
	findProvenAddress: () => Promise.resolve(address),
});
