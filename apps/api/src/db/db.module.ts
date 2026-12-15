import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export const DB = Symbol('DB');
const POOL = Symbol('POOL');
export type Db = NodePgDatabase<typeof schema>;
/** Inject koneksi database: constructor(@InjectDb() private db: Db) */
export const InjectDb = () => Inject(DB);

@Global()
@Module({
  providers: [
    { provide: POOL, useFactory: () => new Pool({ connectionString: process.env.DATABASE_URL }) },
    { provide: DB, inject: [POOL], useFactory: (pool: Pool) => drizzle(pool, { schema }) },
  ],
  exports: [DB],
})
export class DbModule implements OnModuleDestroy {
  constructor(@Inject(POOL) private pool: Pool) {}
  async onModuleDestroy() {
    await this.pool.end();
  }
}

/** Kode error Postgres untuk pelanggaran unique constraint. */
export const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === '23505';
