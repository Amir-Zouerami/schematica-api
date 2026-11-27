import type { ProjectInvitationReadModel } from './project-invitation-read-model.interface';

/** An invitation as its recipient sees it, before they can read the project itself. */
export interface MyProjectInvitationReadModel extends ProjectInvitationReadModel {
	readonly projectName: string;
}
