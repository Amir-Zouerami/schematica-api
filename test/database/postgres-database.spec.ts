import { describe } from 'vitest';

import { postgresEngine } from './engines';
import { describeSqlDatabaseContract } from './sql-database.contract';

describe.skipIf(postgresEngine === null)('PostgreSQL', () => {
	const engine = postgresEngine;
	if (engine === null) return;
	describeSqlDatabaseContract('PostgreSQL', () => engine.create());
});
