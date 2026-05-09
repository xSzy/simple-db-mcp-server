import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { AppConfig } from "./types.js";

const profileSchema = z
  .object({
    type: z.literal("postgres"),
    connectionString: z.string().min(1).optional(),
    host: z.string().min(1).optional(),
    port: z.number().int().positive().optional(),
    database: z.string().min(1).optional(),
    user: z.string().min(1).optional(),
    password: z.string().optional(),
    ssl: z.boolean().optional(),
    maxPoolSize: z.number().int().positive().optional(),
  })
  .superRefine((profile, ctx) => {
    const hasConnString = Boolean(profile.connectionString);
    const hasParts = Boolean(
      profile.host && profile.port && profile.database && profile.user,
    );
    if (!hasConnString && !hasParts) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Profile requires either connectionString or host/port/database/user fields.",
      });
    }
  });

const appConfigSchema = z
  .object({
    profiles: z.record(z.string(), profileSchema),
    defaultProfile: z.string().min(1),
  })
  .superRefine((config, ctx) => {
    if (!(config.defaultProfile in config.profiles)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `defaultProfile '${config.defaultProfile}' does not exist in profiles.`,
      });
    }
  });

export function loadConfig(configPath = "db-config.json"): AppConfig {
  const absolutePath = resolve(configPath);
  let parsed: unknown;
  try {
    const raw = readFileSync(absolutePath, "utf-8");
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `Unable to read config file at '${absolutePath}': ${(error as Error).message}`,
    );
  }

  const validation = appConfigSchema.safeParse(parsed);
  if (!validation.success) {
    throw new Error(
      `Invalid config '${absolutePath}': ${validation.error.issues
        .map((i) => i.message)
        .join("; ")}`,
    );
  }

  return validation.data;
}

export function redactProfiles(config: AppConfig): Record<string, object> {
  const result: Record<string, object> = {};
  for (const [name, profile] of Object.entries(config.profiles)) {
    result[name] = {
      ...profile,
      password: profile.password ? "***redacted***" : undefined,
      connectionString: profile.connectionString
        ? "***redacted***"
        : undefined,
    };
  }
  return result;
}

