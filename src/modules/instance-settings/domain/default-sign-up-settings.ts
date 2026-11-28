import type { SignUpSettings } from '@/shared/application/types/sign-up-settings.interface';

/** Until an administrator decides: no open registration, and GitLab is trusted to vouch. */
export const defaultSignUpSettings: SignUpSettings = { password: false, external: true };
