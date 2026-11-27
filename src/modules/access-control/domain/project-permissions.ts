import type { ProjectPermission } from './types/project-permission.type';
import type { ProjectRole } from './types/project-role.type';

const permissionsByRole: Readonly<Record<ProjectRole, readonly ProjectPermission[]>> = {
	owner: [
		'project.read',
		'project.update',
		'project.delete',
		'project.members.read',
		'project.members.manage',
		'project.invitations.read',
		'project.invitations.manage',
		'api_document.read',
		'api_document.update',
		'environment.read',
		'environment.manage',
		'comment.read',
		'comment.create',
		'comment.manage',
		'notification.read',
		'activity.read',
		'import.preview',
		'import.apply',
		'export.read',
		'export.create',
		'audit.read',
	],
	editor: [
		'project.read',
		'project.update',
		'project.members.read',
		'project.invitations.read',
		'api_document.read',
		'api_document.update',
		'environment.read',
		'environment.manage',
		'comment.read',
		'comment.create',
		'comment.manage',
		'notification.read',
		'activity.read',
		'import.preview',
		'import.apply',
		'export.read',
		'export.create',
		'audit.read',
	],
	viewer: [
		'project.read',
		'project.members.read',
		'project.invitations.read',
		'api_document.read',
		'environment.read',
		'comment.read',
		'comment.create',
		'notification.read',
		'activity.read',
		'export.read',
		'export.create',
		'audit.read',
	],
};

/**
 * Returns a defensive copy of permissions for frontend capability rendering. Authorization still uses
 * the same table so the UI cannot drift away from backend role semantics.
 */
export function getProjectPermissionsForRole(role: ProjectRole): readonly ProjectPermission[] {
	return [...permissionsByRole[role]];
}
