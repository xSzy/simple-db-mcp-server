import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ConnectionManager } from "../connection-manager.js";

export function registerSchemaTools(
  server: McpServer,
  connectionManager: ConnectionManager,
): void {
  server.registerTool(
    "list_schemas",
    {
      description: "List all database schemas.",
      inputSchema: {
        profile: z.string().optional().describe("Database profile name."),
      },
    },
    async ({ profile }) => {
      try {
        const driver = connectionManager.getDriver(profile);
        const schemas = await driver.listSchemas();
        return {
          content: [{ type: "text", text: JSON.stringify(schemas, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: (error as Error).message }],
          isError: true,
        };
      }
    },
  );

  server.registerTool(
    "list_tables",
    {
      description: "List tables in a schema or all user schemas.",
      inputSchema: {
        schema: z.string().optional().describe("Schema name."),
        profile: z.string().optional().describe("Database profile name."),
      },
    },
    async ({ schema, profile }) => {
      try {
        const driver = connectionManager.getDriver(profile);
        const tables = await driver.listTables(schema);
        return {
          content: [{ type: "text", text: JSON.stringify(tables, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: (error as Error).message }],
          isError: true,
        };
      }
    },
  );

  server.registerTool(
    "describe_table",
    {
      description: "Describe columns and metadata for a table.",
      inputSchema: {
        table: z.string().min(1).describe("Table name."),
        schema: z.string().optional().describe("Schema name, default public."),
        profile: z.string().optional().describe("Database profile name."),
      },
    },
    async ({ table, schema, profile }) => {
      try {
        const driver = connectionManager.getDriver(profile);
        const columns = await driver.describeTable(table, schema);
        return {
          content: [{ type: "text", text: JSON.stringify(columns, null, 2) }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: (error as Error).message }],
          isError: true,
        };
      }
    },
  );
}

