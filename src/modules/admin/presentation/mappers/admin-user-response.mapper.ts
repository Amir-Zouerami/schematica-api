import type { PublicAuthUser } from '@/platform/auth/types/public-auth-user.interface';

import type { AdminUserListResponseDto } from '../dto/admin-user-list-response.dto';
import type { AdminUserResponseDto } from '../dto/admin-user-response.dto';

export function toAdminUserResponseDto(user: PublicAuthUser): AdminUserResponseDto {
	return {
		id: user.id,
		email: user.email,
		displayName: user.displayName,
		status: user.status,
		systemRole: user.systemRole,
		createdAt: user.createdAt,
		updatedAt: user.updatedAt,
		lastLoginAt: user.lastLoginAt,
		emailVerified: user.emailVerified,
	};
}

export function toAdminUserListResponseDto(
	users: readonly PublicAuthUser[],
): AdminUserListResponseDto {
	return { items: users.map(toAdminUserResponseDto) };
}
