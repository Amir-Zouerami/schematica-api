import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import { ApplicationError } from '@/shared/application/application-error';

import type { ExternalIdentityProvider, ExternalProfile } from './external-identity-provider';

const timeoutMilliseconds = 10_000;
/** The longest name an account here holds; GitLab allows longer ones. */
const longestName = 120;

/** GitLab, hosted or self-managed, as an OAuth identity provider. */
@Injectable()
export class GitLabIdentityProvider implements ExternalIdentityProvider {
	readonly name = 'gitlab';

	constructor(private readonly env: EnvService) {}

	get enabled(): boolean {
		return this.env.gitlabClientId !== '' && this.env.gitlabClientSecret !== '';
	}

	authorizationUrl(state: string): string {
		const url = new URL('oauth/authorize', this.baseUrl);
		url.search = new URLSearchParams({
			client_id: this.env.gitlabClientId,
			redirect_uri: this.env.gitlabCallbackUrl,
			response_type: 'code',
			scope: 'read_user',
			state,
		}).toString();
		return url.toString();
	}

	async fetchProfile(code: string): Promise<ExternalProfile> {
		const token = await this.requestJson(new URL('oauth/token', this.baseUrl), {
			method: 'POST',
			body: new URLSearchParams({
				client_id: this.env.gitlabClientId,
				client_secret: this.env.gitlabClientSecret,
				code,
				grant_type: 'authorization_code',
				redirect_uri: this.env.gitlabCallbackUrl,
			}),
		});
		const accessToken = token['access_token'];
		if (typeof accessToken !== 'string') throw refused();

		const user = await this.requestJson(new URL('api/v4/user', this.baseUrl), {
			headers: { authorization: `Bearer ${accessToken}` },
		});
		const { id, email, name, username, confirmed_at: confirmedAt } = user;
		if (typeof id !== 'number' || typeof email !== 'string' || email === '') throw refused();
		// A self-managed GitLab can let people in before they confirm. The account here would count
		// as confirmed, and so receive invitations meant for whoever really owns the address.
		if (confirmedAt === null) {
			throw new ApplicationError(
				'UNAUTHORIZED',
				'Confirm your email address in GitLab, then sign in again.',
			);
		}

		return {
			subject: String(id),
			email,
			displayName: shortened(
				typeof name === 'string' && name.trim() !== '' ? name : String(username),
			),
		};
	}

	private get baseUrl(): string {
		const base = this.env.gitlabBaseUrl;
		return base.endsWith('/') ? base : `${base}/`;
	}

	private async requestJson(url: URL, init: RequestInit): Promise<Record<string, unknown>> {
		const response = await fetch(url, {
			...init,
			signal: AbortSignal.timeout(timeoutMilliseconds),
		}).catch(() => null);
		if (response === null || !response.ok) throw refused();
		// A maintenance page or a proxy's error can arrive with a successful status.
		const body: unknown = await response.json().catch(() => null);
		if (typeof body !== 'object' || body === null) throw refused();
		return { ...body };
	}
}

/** Cut to length without leaving half of a two-part character at the end. */
function shortened(name: string): string {
	return name
		.trim()
		.slice(0, longestName)
		.replace(/[\uD800-\uDBFF]$/u, '');
}

function refused(): ApplicationError {
	return new ApplicationError('UNAUTHORIZED', 'GitLab did not confirm who you are.');
}
