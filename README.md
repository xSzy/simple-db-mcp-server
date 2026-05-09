# Simple DB MCP Server

A small Node.js MCP server that lets your IDE talk to a database.

It was built for my own day-to-day work: connect to a few database profiles, ask the assistant to inspect schemas, run read queries, and occasionally execute SQL when I really mean it. Nothing too fancy. Just enough to work.

## ✨ What It Does

- Loads multiple database profiles from `db-config.json`
- Exposes database tools through MCP
- Supports both `stdio` and Streamable HTTP transports
- Uses a small driver layer so more databases can be added later
- Works nicely with IDEs/tools like Cursor, Claude Code, and Claude Desktop

## 🐘 Database Support

Only **PostgreSQL** is supported right now.

More database types may be added later, but no promises on timeline. The driver interface is intentionally simple, so adding MySQL, SQLite, SQL Server, or other databases should be pretty straightforward when the need comes up.

## 🧰 Tools

The server exposes these MCP tools:

- `list_profiles`
- `query` - runs SQL in a read-only transaction
- `execute` - runs write statements like `INSERT`, `UPDATE`, `DELETE`, or DDL
- `list_schemas`
- `list_tables`
- `describe_table`

Every database tool accepts an optional `profile` input. If you skip it, the server uses `defaultProfile` from `db-config.json`.

## 🚧 Project Scope

This is a simple indie-style project, mostly designed to solve my own workflow when working on my stuff.

So please do not expect frequent releases, enterprise-grade polish, or a huge feature roadmap. If it works and fits the common case, that is probably the goal.

That said, contributions are very welcome. If you need another database driver, a cleaner tool response, or better docs, feel free to open an issue or PR.

## 📦 Requirements

- Node.js 20+
- pnpm
- PostgreSQL database credentials

You can use npm too, of course. I will not judge you publicly. Probably.

## 🚀 Setup

Install dependencies:

```bash
pnpm install
```

Create your local config:

```bash
copy db-config.example.json db-config.json
```

Edit `db-config.json` with your real database credentials.

## ⚙️ Config

See `db-config.example.json` for a full example.

```json
{
  "defaultProfile": "dev",
  "profiles": {
    "dev": {
      "type": "postgres",
      "host": "localhost",
      "port": 5432,
      "database": "myapp_dev",
      "user": "dev_user",
      "password": "dev_password"
    }
  }
}
```

You can also use a PostgreSQL connection string:

```json
{
  "defaultProfile": "dev",
  "profiles": {
    "dev": {
      "type": "postgres",
      "connectionString": "postgresql://user:password@localhost:5432/myapp_dev"
    }
  }
}
```

`db-config.json` is gitignored because it may contain secrets.

## ▶️ Run

Build first:

```bash
pnpm build
```

Run with the default `stdio` transport:

```bash
pnpm start
```

Or explicitly:

```bash
node dist/index.js --transport stdio --config db-config.json
```

Run with Streamable HTTP:

```bash
node dist/index.js --transport http --port 3000 --config db-config.json
```

MCP endpoint:

```text
http://localhost:3000/mcp
```

## 🧪 Smoke Test

After building, you can quickly check the configured database connection:

```bash
node scripts/smoke-test.mjs db-config.json
```

The smoke test loads config, opens the database connection, runs `SELECT 1`, lists schemas, and closes the connection.

## 🧠 Use In Cursor / Claude Code

The easiest setup is `stdio`, because your IDE starts the MCP server as a local process.

Build the project first:

```bash
pnpm build
```

Then add something like this to your MCP config:

```json
{
  "mcpServers": {
    "simple-db": {
      "command": "node",
      "args": [
        "D:/source/my-db-mcp-server/dist/index.js",
        "--transport",
        "stdio",
        "--config",
        "D:/source/my-db-mcp-server/db-config.json"
      ]
    }
  }
}
```

Use absolute paths. It saves you from the classic "works in terminal, not in the app" sadness.

After saving the config, restart Cursor, Claude Code, or Claude Desktop. You should see tools like:

- `list_profiles`
- `query`
- `execute`
- `list_schemas`
- `list_tables`
- `describe_table`

### HTTP Mode

If your MCP client supports URL-based MCP servers, start the server manually:

```bash
node dist/index.js --transport http --port 3000 --config db-config.json
```

Then point your client to:

```text
http://localhost:3000/mcp
```

## 📜 npm Alternative

Still using npm? That is okay, we all have phases.

```bash
npm install
npm run build
npm start
```

Everything else works the same.

## 🛠️ Extending To More Databases

Implement a new driver that matches `DatabaseDriver` in `src/drivers/interface.ts`, then register it in `ConnectionManager`.

Right now there is only `PostgresDriver`, but the shape is intentionally boring so the next driver does not need to be a big rewrite.

## 🤝 Contributing

PRs are welcome, especially for:

- new database drivers
- better MCP tool responses
- bug fixes
- docs improvements
- small quality-of-life improvements

Please keep the project small and practical. I would rather have a boring tool that works than a massive abstraction palace.

## 📄 License

This project is released under [The Unlicense](LICENSE).

