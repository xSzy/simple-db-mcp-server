import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ConnectionManager } from "../connection-manager.js";

export function registerQueryTool(
  server: McpServer,
  connectionManager: ConnectionManager,
): void {
  server.registerTool(
    "query",
    {
      title: "Read-only SQL Query",
      description: "Execute a read-only SQL query (SELECT).",
      inputSchema: {
        sql: z.string().min(1).describe("SQL query to execute."),
        profile: z.string().optional().describe("Database profile name."),
      },
    },
    async ({ sql, profile }) => {
      try {
        const driver = connectionManager.getDriver(profile);
        const result = await driver.queryReadOnly(sql);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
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

