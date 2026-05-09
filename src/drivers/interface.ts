import type {
  ColumnInfo,
  ExecuteResult,
  QueryResult,
  TableInfo,
} from "../types.js";

export interface DatabaseDriver {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  query(sql: string): Promise<QueryResult>;
  queryReadOnly(sql: string): Promise<QueryResult>;
  execute(sql: string): Promise<ExecuteResult>;
  listSchemas(): Promise<string[]>;
  listTables(schema?: string): Promise<TableInfo[]>;
  describeTable(table: string, schema?: string): Promise<ColumnInfo[]>;
}

