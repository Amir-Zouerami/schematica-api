import { Inject, Injectable } from '@nestjs/common';

import type { ProjectInvitationRepository } from '@/modules/project-invitations/application/types/project-invitation-repository.interface';
import type { RowReader } from '@/platform/database/sql/row-reader';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { projectRoles } from '@/modules/access-control/domain/types/project-role.type';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { projectInvitationStatuses } from '@/modules/project-invitations/domain/types/project-invitation-status.type';
import {
	readOptionalRow,
	readRows,
	toIsoText,
	toNullableIsoText,
} from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { upsertRow } from '@/platform/database/sql/upsert';

/** An invitation can still be accepted while it is pending and has not passed its expiry. */
const pendingCondition = "status = 'pending' AND expires_at > ?";

@Injectable()
export class SqlProjectInvitationRepository implements ProjectInvitationRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async findById(invitationId: EntityId): Promise<ProjectInvitation | null> {
		const rows = await this.database.all('SELECT * FROM project_invitations WHERE id = ?', [
			invitationId,
		]);
		return readOptionalRow(rows, toInvitation);
	}

	async findPendingByProjectAndEmail(
		projectId: EntityId,
		email: string,
		now: Date,
	): Promise<ProjectInvitation | null> {
		const rows = await this.database.all(
			`SELECT * FROM project_invitations WHERE project_id = ? AND email = ? AND ${pendingCondition} ORDER BY created_at DESC, id LIMIT 1`,
			[projectId, email, toIsoText(now)],
		);
		return readOptionalRow(rows, toInvitation);
	}

	async listByProject(projectId: EntityId): Promise<readonly ProjectInvitation[]> {
		const rows = await this.database.all(
			'SELECT * FROM project_invitations WHERE project_id = ? ORDER BY created_at DESC, id',
			[projectId],
		);
		return readRows(rows, toInvitation);
	}

	async listPendingByEmail(email: string, now: Date): Promise<readonly ProjectInvitation[]> {
		const rows = await this.database.all(
			`SELECT * FROM project_invitations WHERE email = ? AND ${pendingCondition} ORDER BY created_at DESC, id`,
			[email, toIsoText(now)],
		);
		return readRows(rows, toInvitation);
	}

	async save(invitation: ProjectInvitation): Promise<void> {
		const state = invitation.toState();
		await upsertRow(
			this.database,
			{ table: 'project_invitations', key: ['id'] },
			{
				id: state.id,
				project_id: state.projectId,
				email: state.email,
				role: state.role,
				status: state.status,
				inviter_user_id: state.inviter.userId,
				inviter_display_name: state.inviter.displayName,
				inviter_email: state.inviter.email,
				accepted_by_user_id: state.acceptedByUserId,
				expires_at: toIsoText(state.expiresAt),
				created_at: toIsoText(state.createdAt),
				updated_at: toIsoText(state.updatedAt),
				accepted_at: toNullableIsoText(state.acceptedAt),
				revoked_at: toNullableIsoText(state.revokedAt),
			},
		);
	}

	async deleteByProject(projectId: EntityId): Promise<void> {
		await this.database.run('DELETE FROM project_invitations WHERE project_id = ?', [
			projectId,
		]);
	}
}

function toInvitation(row: RowReader): ProjectInvitation {
	return ProjectInvitation.rehydrate({
		id: row.entityId('id'),
		projectId: row.entityId('project_id'),
		email: row.text('email'),
		role: row.oneOf('role', projectRoles),
		status: row.oneOf('status', projectInvitationStatuses),
		inviter: {
			userId: row.entityId('inviter_user_id'),
			displayName: row.text('inviter_display_name'),
			email: row.nullableText('inviter_email'),
		},
		acceptedByUserId: row.nullableEntityId('accepted_by_user_id'),
		expiresAt: row.date('expires_at'),
		createdAt: row.date('created_at'),
		updatedAt: row.date('updated_at'),
		acceptedAt: row.nullableDate('accepted_at'),
		revokedAt: row.nullableDate('revoked_at'),
	});
}
