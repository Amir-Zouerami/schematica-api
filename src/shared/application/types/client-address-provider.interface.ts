/** Where the current request came from. */
export interface ClientAddressProvider {
	getClientAddress(): string;
}
