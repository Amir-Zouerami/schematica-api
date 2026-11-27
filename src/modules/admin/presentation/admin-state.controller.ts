import { Body, Controller, Delete, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { CurrentAdminProvider } from '@/shared/application/types/current-admin-provider.interface';

import { CURRENT_ADMIN_PROVIDER } from '@/shared/application/tokens/current-admin-provider.token';

import { AdminStateSnapshotService } from '../application/admin-state-snapshot.service';
import { DeleteStateBackupResponseDto } from './dto/delete-state-backup-response.dto';
import { StateBackupDetailResponseDto } from './dto/state-backup-detail-response.dto';
import { StateBackupListResponseDto } from './dto/state-backup-list-response.dto';
import { StateBackupSummaryDto } from './dto/state-backup-summary.dto';
import { StateCompactRequestDto } from './dto/state-compact-request.dto';
import { StateCompactResponseDto } from './dto/state-compact-response.dto';
import { StateIntegrityResponseDto } from './dto/state-integrity-response.dto';
import { StateRestoreBackupRequestDto } from './dto/state-restore-backup-request.dto';
import { StateRestoreRequestDto } from './dto/state-restore-request.dto';
import { StateRestoreResponseDto } from './dto/state-restore-response.dto';
import { StateSnapshotResponseDto } from './dto/state-snapshot-response.dto';
import {
	toStateBackupDetailDto,
	toStateBackupSummaryDto,
} from './mappers/state-backup-response.mapper';

/** HTTP adapter for local state backup operations. */
@ApiTags('Admin')
@Controller('admin/state')
export class AdminStateController {
	constructor(
		@Inject(CURRENT_ADMIN_PROVIDER)
		private readonly adminAuthorization: CurrentAdminProvider,
		private readonly snapshots: AdminStateSnapshotService,
	) {}

	@Get('snapshot')
	@ApiOperation({ summary: 'Export a full JSON snapshot of local durable state' })
	@ApiOkResponse({ type: StateSnapshotResponseDto })
	async snapshot(): Promise<StateSnapshotResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.exportSnapshot();
	}

	@Post('validate')
	@ApiOperation({ summary: 'Validate a persistence snapshot before restore' })
	@ApiOkResponse({ type: StateRestoreResponseDto })
	async validate(@Body() body: StateRestoreRequestDto): Promise<StateRestoreResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		const result = await this.snapshots.validateSnapshot(body.snapshot);
		return {
			...result,
			mode: body.mode ?? 'merge',
			dryRun: true,
			restoredAt: new Date().toISOString(),
		};
	}

	@Post('restore')
	@ApiOperation({ summary: 'Restore persistence state from a validated snapshot' })
	@ApiOkResponse({ type: StateRestoreResponseDto })
	async restore(@Body() body: StateRestoreRequestDto): Promise<StateRestoreResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.restoreSnapshot({
			snapshot: body.snapshot,
			mode: body.mode ?? 'merge',
			dryRun: body.dryRun ?? true,
			...(body.confirmation === undefined ? {} : { confirmation: body.confirmation }),
		});
	}

	@Get('integrity')
	@ApiOperation({ summary: 'Check persistence state integrity' })
	@ApiOkResponse({ type: StateIntegrityResponseDto })
	async integrity(): Promise<StateIntegrityResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.checkIntegrity();
	}

	@Post('compact')
	@ApiOperation({ summary: 'Compact persistence state after reviewing integrity issues' })
	@ApiOkResponse({ type: StateCompactResponseDto })
	async compact(@Body() body: StateCompactRequestDto): Promise<StateCompactResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.compactState({
			dryRun: body.dryRun ?? true,
			...(body.collections === undefined ? {} : { collections: body.collections }),
			...(body.confirmation === undefined ? {} : { confirmation: body.confirmation }),
		});
	}

	@Get('backups')
	@ApiOperation({ summary: 'List durable local state backup files' })
	@ApiOkResponse({ type: StateBackupListResponseDto })
	async listBackups(): Promise<StateBackupListResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		const backups = await this.snapshots.listBackups();
		return { backups: backups.map(toStateBackupSummaryDto) };
	}

	@Post('backups')
	@ApiOperation({ summary: 'Create a durable local state backup file' })
	@ApiOkResponse({ type: StateBackupSummaryDto })
	async createBackup(): Promise<StateBackupSummaryDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return toStateBackupSummaryDto(await this.snapshots.createBackup());
	}

	@Get('backups/:backupId')
	@ApiOperation({ summary: 'Read one durable local state backup file' })
	@ApiOkResponse({ type: StateBackupDetailResponseDto })
	async readBackup(@Param('backupId') backupId: string): Promise<StateBackupDetailResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return toStateBackupDetailDto(await this.snapshots.readBackup(backupId));
	}

	@Delete('backups/:backupId')
	@ApiOperation({ summary: 'Delete one durable local state backup file' })
	@ApiOkResponse({ type: DeleteStateBackupResponseDto })
	async deleteBackup(@Param('backupId') backupId: string): Promise<DeleteStateBackupResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.deleteBackup(backupId);
	}

	@Post('backups/:backupId/restore')
	@ApiOperation({ summary: 'Restore persistence state from a saved backup file' })
	@ApiOkResponse({ type: StateRestoreResponseDto })
	async restoreBackup(
		@Param('backupId') backupId: string,
		@Body() body: StateRestoreBackupRequestDto,
	): Promise<StateRestoreResponseDto> {
		await this.adminAuthorization.getRequiredAdminActor();
		return this.snapshots.restoreBackup({
			backupId,
			mode: body.mode ?? 'merge',
			dryRun: body.dryRun ?? true,
			...(body.confirmation === undefined ? {} : { confirmation: body.confirmation }),
		});
	}
}
