import type { PaginatedResult } from '@/shared/application/types/pagination.type';

import type { ProjectActivityItem } from './project-activity-item.interface';

/** Paginated project activity feed. */
export type ListProjectActivityResult = PaginatedResult<ProjectActivityItem>;
