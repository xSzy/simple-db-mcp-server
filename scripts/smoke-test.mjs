import { loadConfig } from "../dist/config.js";
import { ConnectionManager } from "../dist/connection-manager.js";

async function main() {
  const configPath = process.argv[2] ?? "db-config.json";
  console.log(`[smoke-test] Loading config: ${configPath}`);

  const config = loadConfig(configPath);
  const manager = new ConnectionManager(config);

  try {
    console.log("[smoke-test] Initializing database connections...");
    await manager.initialize();

    const driver = manager.getDriver();

    console.log("[smoke-test] Running SELECT 1...");
    const ping = await driver.queryReadOnly("SELECT 1 AS ok");
    console.log(`[smoke-test] Query ok, rowCount=${ping.rowCount}`);

    console.log("[smoke-test] Checking schema list...");
    const schemas = await driver.listSchemas();
    console.log(`[smoke-test] Schemas discovered: ${schemas.length}`);

    console.log("[smoke-test] SUCCESS");
  } finally {
    await manager.closeAll();
    console.log("[smoke-test] Connections closed.");
  }
}

main().catch((error) => {
  console.error("[smoke-test] FAILED:", error.message);
  process.exit(1);
});

