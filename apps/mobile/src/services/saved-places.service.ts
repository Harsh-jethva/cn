import * as SQLite from 'expo-sqlite';

export interface SavedPlaceRecord {
  locationId: string;
  locationType: 'BUILDING' | 'FACILITY';
  savedAt: string;
  notes?: string;
}

export class SavedPlacesService {
  private db: SQLite.SQLiteDatabase | null = null;
  private static memoryFallback: Map<string, SavedPlaceRecord> = new Map();
  private isNativeAvailable = true;

  public async initializeDatabase(): Promise<void> {
    try {
      if (typeof SQLite.openDatabaseAsync === 'function') {
        this.db = await SQLite.openDatabaseAsync('campusnav_app.db');
        await this.db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS saved_places (
            locationId TEXT PRIMARY KEY NOT NULL,
            locationType TEXT NOT NULL,
            savedAt TEXT NOT NULL,
            notes TEXT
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

  public async savePlace(
    locationId: string,
    locationType: 'BUILDING' | 'FACILITY' = 'BUILDING',
    notes?: string,
  ): Promise<void> {
    await this.ensureDb();
    const savedAt = new Date().toISOString();

    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(
        `INSERT INTO saved_places (locationId, locationType, savedAt, notes)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(locationId) DO UPDATE SET
         locationType = excluded.locationType,
         savedAt = excluded.savedAt,
         notes = excluded.notes;`,
        [locationId, locationType, savedAt, notes || null],
      );
    } else {
      SavedPlacesService.memoryFallback.set(locationId, {
        locationId,
        locationType,
        savedAt,
        notes,
      });
    }
  }

  public async removeSavedPlace(locationId: string): Promise<void> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(`DELETE FROM saved_places WHERE locationId = ?;`, [locationId]);
    } else {
      SavedPlacesService.memoryFallback.delete(locationId);
    }
  }

  public async isPlaceSaved(locationId: string): Promise<boolean> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      const row = await this.db.getFirstAsync<SavedPlaceRecord>(
        `SELECT locationId FROM saved_places WHERE locationId = ?;`,
        [locationId],
      );
      return !!row;
    } else {
      return SavedPlacesService.memoryFallback.has(locationId);
    }
  }

  public async toggleSavePlace(
    locationId: string,
    locationType: 'BUILDING' | 'FACILITY' = 'BUILDING',
  ): Promise<boolean> {
    const isSaved = await this.isPlaceSaved(locationId);
    if (isSaved) {
      await this.removeSavedPlace(locationId);
      return false;
    } else {
      await this.savePlace(locationId, locationType);
      return true;
    }
  }

  public async getAllSavedPlaces(): Promise<SavedPlaceRecord[]> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      const rows = await this.db.getAllAsync<SavedPlaceRecord>(
        `SELECT * FROM saved_places ORDER BY savedAt DESC;`,
      );
      return rows;
    } else {
      return Array.from(SavedPlacesService.memoryFallback.values()).sort((a, b) =>
        b.savedAt.localeCompare(a.savedAt),
      );
    }
  }

  public async getSavedPlacesCount(): Promise<number> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      const row = await this.db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM saved_places;`,
      );
      return row?.count ?? 0;
    } else {
      return SavedPlacesService.memoryFallback.size;
    }
  }
}

export const savedPlacesService = new SavedPlacesService();
