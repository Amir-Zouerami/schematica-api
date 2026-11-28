import type { SignUpPolicy } from '@/shared/application/types/sign-up-policy.interface';

/** For tests that are not about who may register. */
export const openSignUpPolicy: SignUpPolicy = {
	current: () => Promise.resolve({ password: true, external: true }),
};
