import express from "express";
import { randomUUID } from "node:crypto";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "./config.js";
import { ConnectionManager } from "./connection-manager.js";
import { createMcpDatabaseServer } from "./server.js";

type TransportMode = "stdio" | "http";

interface CliOptions {
  transport: TransportMode;
  port: number;
  configPath: string;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    transport: "stdio",
    port: 3000,
    configPath: "db-config.json",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--transport" && argv[i + 1]) {
      const value = argv[i + 1];
      if (value === "stdio" || value === "http") {
        options.transport = value;
      } else {
        throw new Error(`Invalid transport '${value}'. Use stdio or http.`);
      }
      i += 1;
    } else if (arg === "--port" && argv[i + 1]) {
      options.port = Number.parseInt(argv[i + 1], 10);
      if (!Number.isInteger(options.port) || options.port <= 0) {
        throw new Error(`Invalid port '${argv[i + 1]}'.`);
      }
      i += 1;
    } else if (arg === "--config" && argv[i + 1]) {
      options.configPath = argv[i + 1];
      i += 1;
    }
  }

  return options;
}

async function runStdio(connectionManager: ConnectionManager): Promise<void> {
  const server = createMcpDatabaseServer(connectionManager);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP database server running on stdio.");
}

async function runHttp(
  connectionManager: ConnectionManager,
  port: number,
): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  const transports = new Map<
    string,
    { transport: StreamableHTTPServerTransport; close: () => Promise<void> }
  >();

  app.all("/mcp", async (req, res) => {
    try {
      const sessionIdHeader = req.header("mcp-session-id");
      if (sessionIdHeader && transports.has(sessionIdHeader)) {
        const existing = transports.get(sessionIdHeader);
        await existing?.transport.handleRequest(req, res, req.body);
        return;
      }

      if (!sessionIdHeader && isInitializeRequest(req.body)) {
        const server = createMcpDatabaseServer(connectionManager);
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sessionId) => {
            transports.set(sessionId, {
              transport,
              close: async () => {
                await transport.close();
                await server.close();
                transports.delete(sessionId);
              },
            });
          },
        });

        transport.onclose = () => {
          const sid = transport.sessionId;
          if (sid) {
            transports.delete(sid);
          }
        };

        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Invalid or missing MCP session." },
        id: null,
      });
    } catch (error) {
      console.error("HTTP transport error:", error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error." },
          id: null,
        });
      }
    }
  });

  const httpServer = app.listen(port, () => {
    console.error(`MCP database server running on http://localhost:${port}/mcp`);
  });

  const shutdown = async (): Promise<void> => {
    httpServer.close();
    await Promise.all(Array.from(transports.values()).map((entry) => entry.close()));
  };

  process.on("SIGINT", () => {
    shutdown()
      .then(() => process.exit(0))
      .catch((error) => {
        console.error("Shutdown error:", error);
        process.exit(1);
      });
  });

  process.on("SIGTERM", () => {
    shutdown()
      .then(() => process.exit(0))
      .catch((error) => {
        console.error("Shutdown error:", error);
        process.exit(1);
      });
  });
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const config = loadConfig(options.configPath);
  const connectionManager = new ConnectionManager(config);

  await connectionManager.initialize();

  const closeAll = async (): Promise<void> => {
    await connectionManager.closeAll();
  };

  process.on("SIGINT", () => {
    closeAll()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });

  process.on("SIGTERM", () => {
    closeAll()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });

  if (options.transport === "http") {
    await runHttp(connectionManager, options.port);
  } else {
    await runStdio(connectionManager);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

