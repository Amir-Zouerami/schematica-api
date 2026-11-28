import type { SignUpSettings } from './sign-up-settings.interface';

export interface SignUpPolicy {
	current(): Promise<SignUpSettings>;
}
