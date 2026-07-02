import type { PublicAuthApiToken } from './public-auth-api-token.interface';

export interface LocalAuthApiTokenResult {
	readonly apiToken: PublicAuthApiToken;
	readonly accessToken: string;
	readonly tokenType: 'Bearer';
}
