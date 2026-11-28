import type { SignUpPolicy } from '@/shared/application/types/sign-up-policy.interface';
import type { SignUpSettings } from '@/shared/application/types/sign-up-settings.interface';

export interface SignUpSettingsRepository extends SignUpPolicy {
	save(settings: SignUpSettings, updatedAt: Date): Promise<void>;
}
