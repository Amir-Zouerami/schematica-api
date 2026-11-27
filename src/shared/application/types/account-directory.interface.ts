import type { Account } from './account.interface';
import type { AuthenticatedActor } from './authenticated-actor.interface';

export interface AccountDirectory {
	listUsers(): Promise<readonly Account[]>;
	getUser(actor: AuthenticatedActor): Promise<Account>;
}
