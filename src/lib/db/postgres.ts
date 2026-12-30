import { Pool, type PoolClient, type QueryResult, type QueryResultRow, types } from "pg";

// Keep timestamps/dates as ISO strings and numeric values as JS numbers
// so row objects match the existing TypeScript types across the app.
types.setTypeParser(1082, (val: string) => val); // DATE -> YYYY-MM-DD
types.setTypeParser(1114, (val: string) => new Date(`${val.replace(" ", "T")}Z`).toISOString()); // TIMESTAMP
types.setTypeParser(1184, (val: string) => new Date(val).toISOString()); // TIMESTAMPTZ
types.setTypeParser(1700, (val: string) => Number(val)); // NUMERIC -> number

let poolInstance: Pool | null = null;

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured for PostgreSQL mode.");
  }

  const isUnixSocket = connectionString.includes("/cloudsql/");
  const useSsl =
    !isUnixSocket &&
    (process.env.PGSSLMODE === "require" ||
      connectionString.includes("sslmode=require"));

  return new Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ...(useSsl
      ? {
          ssl: {
            rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false",
          },
        }
      : {}),
  });
}

export function getPostgresPool(): Pool {
  if (!poolInstance) {
    poolInstance = createPool();
  }
  return poolInstance;
}

export async function pgQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPostgresPool().query<T>(text, params);
}

export async function pgQueryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const res = await pgQuery<T>(text, params);
  return res.rows[0] ?? null;
}

export async function pgTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
