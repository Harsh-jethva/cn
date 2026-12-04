import * as SQLite from 'expo-sqlite';

const ACCESSIBILITY_PREF_KEY = 'accessibility_preference';

/**
 * Persists device-local UI preferences in SQLite (`campusnav_app.db`).
 * Never stores live GPS coordinates or telemetry.
 */
export class PreferencesStoreService {
  private db: SQLite.SQLiteDatabase | null = null;
  private isNativeAvailable = true;
  private memoryPrefs: Map<string, string> = new Map();

  public async initializeDatabase(): Promise<void> {
    try {
      if (typeof SQLite.openDatabaseAsync === 'function') {
        const opened = await SQLite.openDatabaseAsync('campusnav_app.db');
        if (!opened) {
          this.isNativeAvailable = false;
          return;
        }
        this.db = opened;
        await this.db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS user_preferences (
            prefKey TEXT PRIMARY KEY NOT NULL,
            prefValue TEXT NOT NULL
          );
        `);
      } else {
        this.isNativeAvailable = false;
      }
    } catch {
      this.isNativeAvailable = false;
    }
  }

  private async ensureDb(): Promise<void> {
    if (!this.db && this.isNativeAvailable) {
      await this.initializeDatabase();
    }
  }

  public async getAccessibilityPreference(): Promise<boolean> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      const row = await this.db.getFirstAsync<{ prefValue: string }>(
        `SELECT prefValue FROM user_preferences WHERE prefKey = ?;`,
        [ACCESSIBILITY_PREF_KEY],
      );
      return row?.prefValue === 'true';
    }
    return this.memoryPrefs.get(ACCESSIBILITY_PREF_KEY) === 'true';
  }

  public async setAccessibilityPreference(enabled: boolean): Promise<void> {
    await this.ensureDb();
    const val = enabled ? 'true' : 'false';
    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(
        `INSERT INTO user_preferences (prefKey, prefValue)
         VALUES (?, ?)
         ON CONFLICT(prefKey) DO UPDATE SET prefValue = excluded.prefValue;`,
        [ACCESSIBILITY_PREF_KEY, val],
      );
    } else {
      this.memoryPrefs.set(ACCESSIBILITY_PREF_KEY, val);
    }
  }

  public async clearAllForTesting(): Promise<void> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(`DELETE FROM user_preferences;`);
    }
    this.memoryPrefs.clear();
  }

  public resetConnectionForTesting(): void {
    this.db = null;
    this.isNativeAvailable = true;
    this.memoryPrefs.clear();
  }
}

export const preferencesStoreService = new PreferencesStoreService();
