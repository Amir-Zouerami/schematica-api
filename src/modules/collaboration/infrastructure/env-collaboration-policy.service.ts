import { Injectable } from '@nestjs/common';

import { EnvService } from '@/platform/config/env.service';

import type { CollaborationPolicy } from '../application/types/collaboration-policy.interface';

/** Adapts typed environment configuration to the application collaboration policy port. */
@Injectable()
export class EnvCollaborationPolicyService implements CollaborationPolicy {
	constructor(private readonly env: EnvService) {}

	get presenceTtlSeconds(): number {
		return this.env.collaborationPresenceTtlSeconds;
	}

	get lockTtlSeconds(): number {
		return this.env.collaborationLockTtlSeconds;
	}

	get websocketEnabled(): boolean {
		return this.env.websocketEnabled;
	}

	get websocketPath(): string {
		return this.env.websocketPath;
	}
}
