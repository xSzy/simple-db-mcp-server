export type SupportedDatabaseType = "postgres";

export interface DbProfileConfig {
  type: SupportedDatabaseType;
  connectionString?: string;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  ssl?: boolean;
  maxPoolSize?: number;
}

export interface AppConfig {
  profiles: Record<string, DbProfileConfig>;
  defaultProfile: string;
}

export interface QueryResult {
  rows: Record<string, unknown>[];
  rowCount: number;
}

export interface ExecuteResult {
  rowCount: number;
  command?: string;
}

export interface TableInfo {
  schema: string;
  table: string;
}

export interface ColumnInfo {
  schema: string;
  table: string;
  column: string;
  dataType: string;
  isNullable: boolean;
  defaultValue: string | null;
  ordinalPosition: number;
}

