import type { ApiEnvironmentResult } from './api-environment.result';
import type { CreateApiEnvironmentCommand } from './create-api-environment.command';

/** Creates an environment in a project for a person who may manage its environments. */
export interface ApiEnvironmentCreator {
	execute(command: CreateApiEnvironmentCommand): Promise<ApiEnvironmentResult>;
}
