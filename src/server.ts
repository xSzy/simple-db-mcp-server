import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ConnectionManager } from "./connection-manager.js";
import { registerQueryTool } from "./tools/query.js";
import { registerExecuteTool } from "./tools/execute.js";
import { registerSchemaTools } from "./tools/schema.js";

export function createMcpDatabaseServer(
  connectionManager: ConnectionManager,
): McpServer {
  const server = new McpServer({
    name: "db-mcp-server",
    version: "1.0.0",
  });

  server.registerTool(
    "list_profiles",
    {
      description: "List configured database profiles.",
      inputSchema: {
        includeConnectionDetails: z
          .boolean()
          .optional()
          .describe("Whether to include non-sensitive connection details."),
      },
    },
    async ({ includeConnectionDetails }) => {
      const profiles = connectionManager.listProfiles();
      const content = includeConnectionDetails
        ? profiles
        : profiles.map((p) => ({
            name: p.name,
            type: p.type,
            default: p.default,
          }));

      return {
        content: [{ type: "text", text: JSON.stringify(content, null, 2) }],
      };
    },
  );

  registerQueryTool(server, connectionManager);
  registerExecuteTool(server, connectionManager);
  registerSchemaTools(server, connectionManager);
  return server;
}

