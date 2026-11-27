/**
 * Permission names are stable business capabilities, not controller method names. This keeps future
 * WebSocket, REST, and background-job authorization checks aligned.
 */
export type ProjectPermission =
	| 'project.read'
	| 'project.update'
	| 'project.delete'
	| 'project.members.read'
	| 'project.members.manage'
	| 'project.invitations.read'
	| 'project.invitations.manage'
	| 'api_document.read'
	| 'api_document.update'
	| 'environment.read'
	| 'environment.manage'
	| 'comment.read'
	| 'comment.create'
	| 'comment.manage'
	| 'notification.read'
	| 'activity.read'
	| 'import.preview'
	| 'import.apply'
	| 'export.read'
	| 'export.create'
	| 'audit.read';
