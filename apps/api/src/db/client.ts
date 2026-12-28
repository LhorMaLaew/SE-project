import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

export function createDatabase(url: string) {
  const pool = new pg.Pool({
    connectionString: url,
    connectionTimeoutMillis: 2000,
    query_timeout: 5000,
  });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => console.error("Idle database connection failed:", error.message));

  const db = drizzle(pool);
  return {
    db,
    ping: async () => {
      await db.execute(sql`select 1`);
    },
    close: () => pool.end(),
  };
}
