import type { ProjectMembershipReadModel } from './project-membership-read-model.interface';

/** A membership together with the person behind it; both fields are null if no account exists. */
export interface ProjectMemberReadModel extends ProjectMembershipReadModel {
	readonly displayName: string | null;
	readonly email: string | null;
}
