import { Pool } from "pg";
import type { DatabaseDriver } from "./interface.js";
import type {
  ColumnInfo,
  DbProfileConfig,
  ExecuteResult,
  QueryResult,
  TableInfo,
} from "../types.js";

export class PostgresDriver implements DatabaseDriver {
  private readonly pool: Pool;

  constructor(profile: DbProfileConfig) {
    this.pool = new Pool({
      connectionString: profile.connectionString,
      host: profile.host,
      port: profile.port,
      database: profile.database,
      user: profile.user,
      password: profile.password,
      ssl: profile.ssl ? { rejectUnauthorized: false } : undefined,
      max: profile.maxPoolSize ?? 10,
    });
  }

  async connect(): Promise<void> {
    const client = await this.pool.connect();
    client.release();
  }

  async disconnect(): Promise<void> {
    await this.pool.end();
  }

  async query(sql: string): Promise<QueryResult> {
    const result = await this.pool.query(sql);
    return {
      rows: result.rows as Record<string, unknown>[],
      rowCount: result.rowCount ?? 0,
    };
  }

  async queryReadOnly(sql: string): Promise<QueryResult> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET TRANSACTION READ ONLY");
      const result = await client.query(sql);
      await client.query("ROLLBACK");
      return {
        rows: result.rows as Record<string, unknown>[],
        rowCount: result.rowCount ?? 0,
      };
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async execute(sql: string): Promise<ExecuteResult> {
    const result = await this.pool.query(sql);
    return {
      rowCount: result.rowCount ?? 0,
      command: result.command,
    };
  }

  async listSchemas(): Promise<string[]> {
    const result = await this.pool.query<{
      schema_name: string;
    }>(
      `SELECT schema_name
       FROM information_schema.schemata
       WHERE schema_name NOT IN ('pg_catalog', 'information_schema')
       ORDER BY schema_name`,
    );
    return result.rows.map((r) => r.schema_name);
  }

  async listTables(schema?: string): Promise<TableInfo[]> {
    if (schema) {
      const result = await this.pool.query<{
        table_schema: string;
        table_name: string;
      }>(
        `SELECT table_schema, table_name
         FROM information_schema.tables
         WHERE table_type = 'BASE TABLE' AND table_schema = $1
         ORDER BY table_schema, table_name`,
        [schema],
      );
      return result.rows.map((r) => ({ schema: r.table_schema, table: r.table_name }));
    }

    const result = await this.pool.query<{
      table_schema: string;
      table_name: string;
    }>(
      `SELECT table_schema, table_name
       FROM information_schema.tables
       WHERE table_type = 'BASE TABLE'
         AND table_schema NOT IN ('pg_catalog', 'information_schema')
       ORDER BY table_schema, table_name`,
    );
    return result.rows.map((r) => ({ schema: r.table_schema, table: r.table_name }));
  }

  async describeTable(table: string, schema?: string): Promise<ColumnInfo[]> {
    const effectiveSchema = schema ?? "public";
    const result = await this.pool.query<{
      table_schema: string;
      table_name: string;
      column_name: string;
      data_type: string;
      is_nullable: "YES" | "NO";
      column_default: string | null;
      ordinal_position: number;
    }>(
      `SELECT
         table_schema,
         table_name,
         column_name,
         data_type,
         is_nullable,
         column_default,
         ordinal_position
       FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2
       ORDER BY ordinal_position`,
      [effectiveSchema, table],
    );

    return result.rows.map((r) => ({
      schema: r.table_schema,
      table: r.table_name,
      column: r.column_name,
      dataType: r.data_type,
      isNullable: r.is_nullable === "YES",
      defaultValue: r.column_default,
      ordinalPosition: r.ordinal_position,
    }));
  }
}

