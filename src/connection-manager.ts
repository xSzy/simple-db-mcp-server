import type { AppConfig } from "./types.js";
import type { DatabaseDriver } from "./drivers/interface.js";
import { PostgresDriver } from "./drivers/postgres.js";

export class ConnectionManager {
  private readonly drivers = new Map<string, DatabaseDriver>();

  constructor(private readonly config: AppConfig) {}

  async initialize(): Promise<void> {
    for (const [profileName, profile] of Object.entries(this.config.profiles)) {
      if (profile.type !== "postgres") {
        throw new Error(`Unsupported profile type '${profile.type}' for '${profileName}'.`);
      }
      const driver = new PostgresDriver(profile);
      await driver.connect();
      this.drivers.set(profileName, driver);
    }
  }

  getDriver(profile?: string): DatabaseDriver {
    const resolvedProfile = profile ?? this.config.defaultProfile;
    const driver = this.drivers.get(resolvedProfile);
    if (!driver) {
      throw new Error(`Unknown database profile '${resolvedProfile}'.`);
    }
    return driver;
  }

  listProfiles(): { name: string; type: string; default: boolean }[] {
    return Object.entries(this.config.profiles).map(([name, profile]) => ({
      name,
      type: profile.type,
      default: name === this.config.defaultProfile,
    }));
  }

  async closeAll(): Promise<void> {
    await Promise.all(Array.from(this.drivers.values()).map((driver) => driver.disconnect()));
    this.drivers.clear();
  }
}

