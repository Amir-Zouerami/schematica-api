export interface ExternalProfile {
	/** The provider's stable id for the person. */
	readonly subject: string;
	readonly email: string;
	readonly displayName: string;
}

/** A third party that can vouch for who someone is, through the OAuth authorization-code flow. */
export interface ExternalIdentityProvider {
	readonly name: string;
	readonly enabled: boolean;
	authorizationUrl(state: string): string;
	/** Exchanges a one-time code for the person's profile. */
	fetchProfile(code: string): Promise<ExternalProfile>;
}

export const EXTERNAL_IDENTITY_PROVIDER = Symbol('EXTERNAL_IDENTITY_PROVIDER');
