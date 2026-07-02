import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { SystemInfoService } from '../application/system-info.service';

import type { SystemInfoResponse } from '../application/types/system-info-response.interface';

@ApiTags('system')
@Controller('system')
export class SystemController {
	constructor(private readonly systemInfo: SystemInfoService) {}

	@Get('info')
	@ApiOkResponse({ description: 'Frontend bootstrap metadata and public backend capabilities.' })
	getInfo(): SystemInfoResponse {
		return this.systemInfo.getInfo();
	}
}
