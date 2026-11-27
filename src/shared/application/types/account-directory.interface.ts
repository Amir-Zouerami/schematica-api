import type { Account } from './account.interface';
import type { AuthenticatedActor } from './authenticated-actor.interface';

export interface AccountDirectory {
	listUsers(): Promise<readonly Account[]>;
	/** Null for people who have no stored account, such as development-header actors. */
	findUser(userId: string): Promise<Account | null>;
	getUser(actor: AuthenticatedActor): Promise<Account>;
}
