import fs from 'node:fs';
import path from 'node:path';
import { BuildingModel } from '../models/building.model.js';
import { EntranceModel } from '../models/entrance.model.js';
import { FacilityModel } from '../models/facility.model.js';
import { EventModel } from '../models/event.model.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../utils/logger.js';

export interface MigrationAction {
  collection: 'Building' | 'Entrance' | 'CampusFacility' | 'CampusEvent';
  documentId: string;
  action: 'MIGRATED' | 'UNLINKED_DATA_GAP' | 'MARKED_NEEDS_REVIEW' | 'NO_OP';
  fromLocationId?: string | null;
  toLocationId?: string | null;
  reason: string;
}

export interface MigrationReport {
  dryRun: boolean;
  snapshotPath?: string;
  migratedCount: number;
  unlinkedDataGapCount: number;
  needsReviewCount: number;
  dataGaps: string[];
  actions: MigrationAction[];
}

const APPROVED_EXACT_MAP: Record<string, string> = {
  'bldg-depstar-001': 'CHARUSAT-LOC-DEPSTAR',
  bldg_depstar: 'CHARUSAT-LOC-DEPSTAR',
  bldg_admin: 'CHARUSAT-LOC-ADMIN',
  'bldg-admin-001': 'CHARUSAT-LOC-ADMIN',
  bldg_cmpica: 'CHARUSAT-LOC-CMPICA',
  bldg_rpcp: 'CHARUSAT-LOC-RPCP',
  bldg_pdpias: 'CHARUSAT-LOC-PDPIAS',
  bldg_mtin: 'CHARUSAT-LOC-MTIN',
  bldg_arip: 'CHARUSAT-LOC-ARIP',
  bldg_i2im: 'CHARUSAT-LOC-IIIM',
  bldg_iiim: 'CHARUSAT-LOC-IIIM',
  bldg_girls_hostel: 'CHARUSAT-LOC-GIRLS-HOSTEL',
};

export async function migrateCanonicalIds(options?: {
  dryRun?: boolean;
  snapshotDir?: string;
}): Promise<MigrationReport> {
  const dryRun = options?.dryRun ?? false;
  const actions: MigrationAction[] = [];
  const dataGaps: string[] = [
    'KRC (Knowledge Resource Centre / Central Library): no canonical building polygon exists in the 22 GIS buildings; requires physical survey.',
    'Boys Hostel: no boys hostel exists in the 22 canonical GIS buildings (only CHARUSAT-LOC-GIRLS-HOSTEL); requires survey.',
  ];

  const [buildings, entrances, facilities, events] = await Promise.all([
    BuildingModel.find({}).lean().exec(),
    EntranceModel.find({}).lean().exec(),
    FacilityModel.find({}).lean().exec(),
    EventModel.find({}).lean().exec(),
  ]);

  let snapshotPath: string | undefined;
  if (!dryRun) {
    const dir = options?.snapshotDir ?? path.join(process.cwd(), 'data/migrations');
    fs.mkdirSync(dir, { recursive: true });
    snapshotPath = path.join(dir, `snapshot-${Date.now()}.json`);
    fs.writeFileSync(
      snapshotPath,
      JSON.stringify({ buildings, entrances, facilities, events }, null, 2),
      'utf8',
    );
  }

  // 1. Protect generic CSPIT building if present
  for (const b of buildings) {
    if (b.id === 'bldg_cspit') {
      actions.push({
        collection: 'Building',
        documentId: b.id,
        action: 'MARKED_NEEDS_REVIEW',
        fromLocationId: b.id,
        toLocationId: null,
        reason: 'Generic bldg_cspit is ambiguous between CHARUSAT-LOC-CSPIT-BLDG1 and CHARUSAT-LOC-CSPIT-BLDG3.',
      });
      if (!dryRun) {
        await BuildingModel.updateOne(
          { id: b.id },
          {
            $set: {
              needsReview: true,
              reviewReason: 'Ambiguous generic CSPIT ID; requires owner assignment to BLDG1 or BLDG3.',
            },
          },
        );
      }
    }
  }

  // 2. Migrate Facilities (protect existing records, never delete)
  for (const fac of facilities) {
    const bid = fac.buildingId ?? null;

    if (fac.id === 'fac-central-library' || bid === 'bldg_krc') {
      actions.push({
        collection: 'CampusFacility',
        documentId: fac.id,
        action: 'UNLINKED_DATA_GAP',
        fromLocationId: bid,
        toLocationId: null,
        reason: 'KRC has no canonical building; unlinked from CSPIT-1 and flagged as survey data gap.',
      });
      if (!dryRun) {
        await FacilityModel.updateOne(
          { id: fac.id },
          {
            $unset: { buildingId: '' },
            $set: {
              needsReview: false,
              reviewReason: 'KRC data gap: no canonical building exists yet for navigation.',
            },
          },
        );
      }
      continue;
    }

    if (fac.id === 'fac-campus-food-court' || fac.id === 'fac-sports-pavilion' || !bid) {
      actions.push({
        collection: 'CampusFacility',
        documentId: fac.id,
        action: 'MARKED_NEEDS_REVIEW',
        fromLocationId: bid,
        toLocationId: null,
        reason: 'Facility has no confirmed canonical buildingId; marked NEEDS_REVIEW without guessing.',
      });
      if (!dryRun) {
        await FacilityModel.updateOne(
          { id: fac.id },
          {
            $set: {
              needsReview: true,
              reviewReason: 'Unassigned or ambiguous venue; requires owner confirmation.',
            },
          },
        );
      }
      continue;
    }

    // Approved CE & EE/EC mapping for bldg-cspit-001
    if (bid === 'bldg-cspit-001') {
      const target = 'CHARUSAT-LOC-CSPIT-BLDG1';
      actions.push({
        collection: 'CampusFacility',
        documentId: fac.id,
        action: 'MIGRATED',
        fromLocationId: bid,
        toLocationId: target,
        reason: 'Approved CE/EE/EC mapping bldg-cspit-001 -> CHARUSAT-LOC-CSPIT-BLDG1.',
      });
      if (!dryRun) {
        await FacilityModel.updateOne({ id: fac.id }, { $set: { buildingId: target } });
      }
      continue;
    }

    if (bid === 'bldg_cspit') {
      actions.push({
        collection: 'CampusFacility',
        documentId: fac.id,
        action: 'MARKED_NEEDS_REVIEW',
        fromLocationId: bid,
        toLocationId: null,
        reason: 'Generic bldg_cspit reference requires owner review before mapping.',
      });
      if (!dryRun) {
        await FacilityModel.updateOne(
          { id: fac.id },
          {
            $set: {
              needsReview: true,
              reviewReason: 'Generic bldg_cspit reference; do not auto-map to BLDG1 or BLDG3.',
            },
          },
        );
      }
      continue;
    }

    const mapped = APPROVED_EXACT_MAP[bid];
    if (mapped) {
      actions.push({
        collection: 'CampusFacility',
        documentId: fac.id,
        action: 'MIGRATED',
        fromLocationId: bid,
        toLocationId: mapped,
        reason: `Approved canonical mapping ${bid} -> ${mapped}.`,
      });
      if (!dryRun) {
        await FacilityModel.updateOne({ id: fac.id }, { $set: { buildingId: mapped } });
      }
    }
  }

  // 3. Migrate Events (protect existing events; evt-techfest-2026 -> NEEDS_REVIEW)
  for (const evt of events) {
    const lid = evt.locationId;
    if (evt.id === 'evt-techfest-2026' || lid === 'bldg_cspit') {
      actions.push({
        collection: 'CampusEvent',
        documentId: evt.id,
        action: 'MARKED_NEEDS_REVIEW',
        fromLocationId: lid,
        toLocationId: lid,
        reason: 'Approved decision: evt-techfest-2026 venue marked NEEDS_REVIEW until owner chooses BLDG1 or BLDG3.',
      });
      if (!dryRun) {
        await EventModel.updateOne(
          { id: evt.id },
          {
            $set: {
              needsReview: true,
              reviewReason: 'Ambiguous CSPIT venue; requires owner assignment to BLDG1 or BLDG3.',
            },
          },
        );
      }
      continue;
    }

    const mapped = APPROVED_EXACT_MAP[lid];
    if (mapped) {
      actions.push({
        collection: 'CampusEvent',
        documentId: evt.id,
        action: 'MIGRATED',
        fromLocationId: lid,
        toLocationId: mapped,
        reason: `Approved canonical mapping ${lid} -> ${mapped}.`,
      });
      if (!dryRun) {
        await EventModel.updateOne({ id: evt.id }, { $set: { locationId: mapped } });
      }
    }
  }

  return {
    dryRun,
    snapshotPath,
    migratedCount: actions.filter((a) => a.action === 'MIGRATED').length,
    unlinkedDataGapCount: actions.filter((a) => a.action === 'UNLINKED_DATA_GAP').length,
    needsReviewCount: actions.filter((a) => a.action === 'MARKED_NEEDS_REVIEW').length,
    dataGaps,
    actions,
  };
}

export async function rollbackCanonicalIdMigration(snapshotPath: string): Promise<void> {
  const raw = JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) as {
    buildings: Array<Record<string, unknown>>;
    entrances: Array<Record<string, unknown>>;
    facilities: Array<Record<string, unknown>>;
    events: Array<Record<string, unknown>>;
  };

  const restoreCollection = async (
    Model: {
      replaceOne(
        filter: { id: string },
        doc: Record<string, unknown>,
        options: { upsert: boolean },
      ): Promise<unknown>;
    },
    docs: Array<Record<string, unknown>>,
  ) => {
    for (const doc of docs) {
      const rest: Record<string, unknown> = { ...doc };
      delete rest['_id'];
      delete rest['__v'];
      if (typeof rest.id === 'string') {
        await Model.replaceOne({ id: rest.id }, rest, { upsert: true });
      }
    }
  };

  await restoreCollection(BuildingModel, raw.buildings ?? []);
  await restoreCollection(EntranceModel, raw.entrances ?? []);
  await restoreCollection(FacilityModel, raw.facilities ?? []);
  await restoreCollection(EventModel, raw.events ?? []);
}

const isCli =
  process.argv[1]?.endsWith('migrate-canonical-ids.ts') ||
  process.argv[1]?.endsWith('migrate-canonical-ids.js');

if (isCli) {
  const dryRun = process.argv.includes('--dry-run');
  const rollbackIdx = process.argv.indexOf('--rollback');
  const rollbackFile = rollbackIdx !== -1 ? process.argv[rollbackIdx + 1] : undefined;

  (async () => {
    try {
      await connectDatabase();
      if (rollbackFile) {
        await rollbackCanonicalIdMigration(rollbackFile);
        console.info(`Rolled back migration from snapshot: ${rollbackFile}`);
      } else {
        const report = await migrateCanonicalIds({ dryRun });
        console.info(JSON.stringify(report, null, 2));
      }
    } catch (err) {
      logger.error('[migrate-canonical-ids] Failed:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}
