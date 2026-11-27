import { SqliteDatabase } from '@/platform/database/sql/sqlite-database';

import { describeSqlDatabaseContract } from './sql-database.contract';

describeSqlDatabaseContract('SQLite', () => Promise.resolve(new SqliteDatabase(':memory:')));
