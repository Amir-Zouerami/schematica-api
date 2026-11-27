import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';
import { ApplicationError } from '@/shared/application/application-error';

import type { ExternalIdentityProvider, ExternalProfile } from './external-identity-provider';

const timeoutMilliseconds = 10_000;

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
		const { id, email, name, username } = user;
		if (typeof id !== 'number' || typeof email !== 'string' || email === '') throw refused();

		return {
			subject: String(id),
			email,
			displayName: typeof name === 'string' && name !== '' ? name : String(username),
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
		const body: unknown = await response.json();
		if (typeof body !== 'object' || body === null) throw refused();
		return { ...body };
	}
}

function refused(): ApplicationError {
	return new ApplicationError('UNAUTHORIZED', 'GitLab did not confirm who you are.');
}
