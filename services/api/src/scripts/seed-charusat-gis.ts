import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  CampusBoundaryFeature,
  CampusGateFeature,
  FacilityCapabilityStatus,
  GeoJSONPointCoordinates,
  LocationVerificationStatus,
  validateSpatialProvenance,
} from '@campusnav/shared';
import { BuildingModel } from '../models/building.model.js';
import { PedestrianNodeModel } from '../models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../models/pedestrian-edge.model.js';
import { CampusMetadataModel } from '../models/campus-metadata.model.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../utils/logger.js';

export interface SeedCharusatGisOptions {
  dryRun?: boolean;
  rootDir?: string;
}

export interface SeedCharusatGisResult {
  dryRun: boolean;
  datasetVersion: string;
  buildingsProcessed: number;
  nodesProcessed: number;
  edgesProcessed: number;
  gatesProcessed: number;
  boundaryLoaded: boolean;
  upsertedCounts: {
    buildings: number;
    nodes: number;
    edges: number;
  };
}

function resolveWorkspaceRoot(explicitRoot?: string): string {
  if (explicitRoot) return explicitRoot;
  let curr = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(curr, 'tools/charusat-gis/processed/reconciliation/canonical_buildings.geojson'))) {
      return curr;
    }
    const parent = path.dirname(curr);
    if (parent === curr) break;
    curr = parent;
  }
  return process.cwd();
}

function mapVerificationStatus(rawStatus?: string): LocationVerificationStatus {
  if (rawStatus === 'VERIFIED') return LocationVerificationStatus.VERIFIED;
  if (rawStatus === 'DEPRECATED') return LocationVerificationStatus.DEPRECATED;
  if (rawStatus === 'PENDING') return LocationVerificationStatus.PENDING;
  // OFFICIAL_UNVERIFIED, LIKELY, UNVERIFIED, MISSING -> never upgrade to VERIFIED
  return LocationVerificationStatus.UNVERIFIED;
}

interface GeoFeature<P, G> {
  properties: P;
  geometry: G;
}

interface RawBuildingProperties {
  canonicalLocationId: string;
  officialName: string;
  abbreviation?: string;
  category?: string;
  centroid: GeoJSONPointCoordinates;
  sourceDocument?: string;
  provenance?: {
    verificationStatus?: string;
    source?: string;
  };
}

interface RawNodeProperties {
  nodeId: string;
}

interface RawEdgeProperties {
  edgeId: string;
  fromNode: string;
  toNode: string;
  distanceMeters: number | string;
  accessibility?: string;
  class?: string;
  verificationStatus?: string;
  source?: string;
  sourceId?: string;
}

interface RawGateProperties {
  gateId: string;
  name: string;
  type?: string;
  locationDescription?: string;
  provenance?: {
    verificationStatus?: string;
    source?: string;
  };
}

interface RawBoundaryProperties {
  boundaryType?: string;
  areaAcres?: number;
  areaSqM?: number;
  source?: string;
  provenance?: {
    verificationStatus?: string;
  };
}

export async function seedCharusatGis(
  options: SeedCharusatGisOptions = {},
): Promise<SeedCharusatGisResult> {
  const dryRun = options.dryRun ?? false;
  const root = resolveWorkspaceRoot(options.rootDir);

  const relPaths = {
    buildings: 'tools/charusat-gis/processed/reconciliation/canonical_buildings.geojson',
    nodes: 'tools/charusat-gis/processed/graph/planarized/planarized-nodes.geojson',
    edges: 'tools/charusat-gis/processed/graph/planarized/planarized-edges.geojson',
    gates: 'tools/charusat-gis/processed/reconciliation/gates.geojson',
    boundary: 'tools/charusat-gis/processed/reconciliation/canonical_campus_boundary.geojson',
    registry: 'tools/charusat-gis/output/zero-survey-audit/facility-capability-registry.json',
  };

  const hash = crypto.createHash('sha256');
  const parseRaw = <T>(rel: string): T => {
    const full = path.join(root, rel);
    const content = fs.readFileSync(full, 'utf8');
    hash.update(rel);
    hash.update(content);
    return JSON.parse(content) as T;
  };

  const buildingsGeo = parseRaw<{
    features: Array<
      GeoFeature<
        RawBuildingProperties,
        { type: 'Polygon'; coordinates: GeoJSONPointCoordinates[][] }
      >
    >;
  }>(relPaths.buildings);
  const nodesGeo = parseRaw<{
    features: Array<GeoFeature<RawNodeProperties, { coordinates: GeoJSONPointCoordinates }>>;
  }>(relPaths.nodes);
  const edgesGeo = parseRaw<{
    features: Array<GeoFeature<RawEdgeProperties, { coordinates: GeoJSONPointCoordinates[] }>>;
  }>(relPaths.edges);
  const gatesGeo = parseRaw<{
    features: Array<GeoFeature<RawGateProperties, { coordinates: GeoJSONPointCoordinates }>>;
  }>(relPaths.gates);
  const boundaryGeo = parseRaw<{
    features: Array<
      GeoFeature<
        RawBoundaryProperties | undefined,
        { type: 'Polygon'; coordinates: GeoJSONPointCoordinates[][] }
      >
    >;
  }>(relPaths.boundary);
  const registryJson = parseRaw<{
    facilities: Array<{ facilityId: string; capabilityStatus: FacilityCapabilityStatus }>;
  }>(relPaths.registry);
  const datasetVersion = `charusat-gis-${hash.digest('hex').slice(0, 16)}`;

  const capabilityByFacilityId = new Map<string, FacilityCapabilityStatus>();
  for (const f of registryJson.facilities) {
    capabilityByFacilityId.set(f.facilityId, f.capabilityStatus);
  }

  // Build incident edge map for derived node provenance
  const incidentEdgesByNode = new Map<string, string[]>();
  for (const ef of edgesGeo.features) {
    const p = ef.properties;
    const eid = String(p.edgeId);
    for (const nid of [String(p.fromNode), String(p.toNode)]) {
      const list = incidentEdgesByNode.get(nid) ?? [];
      list.push(eid);
      incidentEdgesByNode.set(nid, list);
    }
  }

  const buildingRecords = buildingsGeo.features.map((f) => {
    const p = f.properties;
    const id = String(p.canonicalLocationId);
    const verificationStatus = mapVerificationStatus(p.provenance?.verificationStatus);
    const source = String(p.provenance?.source || 'CHARUSAT_OFFICIAL_GREEN_AUDIT');
    const sourceReference = String(p.sourceDocument || id);
    const provCheck = validateSpatialProvenance(
      { source, sourceReference, verificationStatus },
      { isProductionSeed: true },
    );
    if (!provCheck.isValid) {
      throw new Error(`Invalid building provenance for ${id}: ${provCheck.errors.join('; ')}`);
    }

    return {
      id,
      name: String(p.officialName),
      code: String(p.abbreviation || id).toUpperCase(),
      description: p.category ? `${p.category} — ${p.officialName}` : String(p.officialName),
      coordinates: p.centroid as GeoJSONPointCoordinates,
      footprintGeometry: f.geometry,
      exteriorEntranceIds: [] as string[],
      departmentNames: [] as string[],
      verificationStatus,
      source,
      sourceReference,
      isActive: true,
      capabilityStatus:
        capabilityByFacilityId.get(id) ?? FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
      needsReview: false,
    };
  });

  const edgeRecords = edgesGeo.features.map((f) => {
    const p = f.properties;
    const id = String(p.edgeId);
    const verificationStatus = mapVerificationStatus(p.verificationStatus);
    const source = String(p.source || 'OPENSTREETMAP_PEDESTRIAN_NETWORK');
    const sourceReference = String(p.sourceId || id);
    const provCheck = validateSpatialProvenance(
      { source, sourceReference, verificationStatus },
      { isProductionSeed: true },
    );
    if (!provCheck.isValid) {
      throw new Error(`Invalid edge provenance for ${id}: ${provCheck.errors.join('; ')}`);
    }

    return {
      id,
      startNodeId: String(p.fromNode),
      endNodeId: String(p.toNode),
      geometry: f.geometry.coordinates as GeoJSONPointCoordinates[],
      distanceMeters: Math.max(0.01, Number(p.distanceMeters)),
      isAccessible: p.accessibility === 'ACCESSIBLE',
      surfaceType: String(p.class || 'Paved'),
      speedMetersPerSecond: 1.34,
      verificationStatus,
      source,
      sourceReference,
      isActive: true,
    };
  });

  const nodeRecords = nodesGeo.features.map((f) => {
    const p = f.properties;
    const id = String(p.nodeId);
    const incident = incidentEdgesByNode.get(id) ?? [];
    const source = 'DERIVED_FROM_PLANARIZED_EDGES';
    const sourceReference =
      incident.length > 0
        ? `planarize_graph.py | edges:${incident.join(',')}`
        : `planarize_graph.py | node:${id}`;
    // Never upgrade synthesized planarized nodes to VERIFIED
    const verificationStatus = LocationVerificationStatus.UNVERIFIED;

    const provCheck = validateSpatialProvenance(
      { source, sourceReference, verificationStatus },
      { isProductionSeed: true },
    );
    if (!provCheck.isValid) {
      throw new Error(`Invalid node provenance for ${id}: ${provCheck.errors.join('; ')}`);
    }

    return {
      id,
      coordinates: f.geometry.coordinates as GeoJSONPointCoordinates,
      connectedEdgeIds: incident,
      verificationStatus,
      source,
      sourceReference,
      isActive: true,
    };
  });

  const gates: CampusGateFeature[] = gatesGeo.features.map((f) => {
    const p = f.properties;
    return {
      id: String(p.gateId),
      name: String(p.name),
      gateType: String(p.type || 'gate'),
      isPublicIngress: String(p.gateId) === 'GATE-01',
      coordinates: f.geometry.coordinates as GeoJSONPointCoordinates,
      source: String(p.provenance?.source || 'CHARUSAT_GATES'),
      sourceReference: String(p.locationDescription || p.gateId),
      verificationStatus: mapVerificationStatus(p.provenance?.verificationStatus),
    };
  });

  const bf = boundaryGeo.features[0];
  const campusBoundary: CampusBoundaryFeature | null = bf
    ? {
        id: 'CHARUSAT-CAMPUS-BOUNDARY',
        name: String(bf.properties?.boundaryType || 'OFFICIAL_INSTITUTIONAL_PARCEL'),
        geometry: bf.geometry,
        areaAcres: typeof bf.properties?.areaAcres === 'number' ? bf.properties.areaAcres : undefined,
        areaSqMeters: typeof bf.properties?.areaSqM === 'number' ? bf.properties.areaSqM : undefined,
        source: String(bf.properties?.source || 'CHARUSAT_GREEN_AUDIT_2021'),
        sourceReference: 'canonical_campus_boundary.geojson',
        verificationStatus: mapVerificationStatus(bf.properties?.provenance?.verificationStatus),
      }
    : null;

  let upsertedBuildings = 0;
  let upsertedNodes = 0;
  let upsertedEdges = 0;

  if (!dryRun) {
    for (const b of buildingRecords) {
      // If a legacy synthetic fixture occupies the same unique `code`, free the canonical code
      const collision = await BuildingModel.findOne({
        code: b.code,
        id: { $ne: b.id },
        source: 'SYNTHETIC_TEST_FIXTURE',
      }).lean();
      if (collision) {
        await BuildingModel.updateOne(
          { id: collision.id },
          { $set: { code: `LEGACY_${b.code}_${collision.id}`.toUpperCase() } },
        );
      }
      await BuildingModel.updateOne({ id: b.id }, { $set: b }, { upsert: true });
      upsertedBuildings++;
    }
    for (const n of nodeRecords) {
      await PedestrianNodeModel.updateOne({ id: n.id }, { $set: n }, { upsert: true });
      upsertedNodes++;
    }
    for (const e of edgeRecords) {
      await PedestrianEdgeModel.updateOne({ id: e.id }, { $set: e }, { upsert: true });
      upsertedEdges++;
    }
    await CampusMetadataModel.updateOne(
      { key: 'active' },
      {
        $set: {
          key: 'active',
          datasetVersion,
          gates,
          campusBoundary,
        },
      },
      { upsert: true },
    );
  }

  return {
    dryRun,
    datasetVersion,
    buildingsProcessed: buildingRecords.length,
    nodesProcessed: nodeRecords.length,
    edgesProcessed: edgeRecords.length,
    gatesProcessed: gates.length,
    boundaryLoaded: campusBoundary !== null,
    upsertedCounts: {
      buildings: upsertedBuildings,
      nodes: upsertedNodes,
      edges: upsertedEdges,
    },
  };
}

const isCli =
  process.argv[1]?.endsWith('seed-charusat-gis.ts') ||
  process.argv[1]?.endsWith('seed-charusat-gis.js');

if (isCli) {
  const dryRun = process.argv.includes('--dry-run');
  (async () => {
    try {
      if (!dryRun) {
        await connectDatabase();
      }
      const result = await seedCharusatGis({ dryRun });
      logger.info(`[seed-charusat-gis] Result: ${JSON.stringify(result)}`);
      console.info(JSON.stringify(result, null, 2));
    } catch (err) {
      logger.error('[seed-charusat-gis] Failed:', err);
      process.exitCode = 1;
    } finally {
      if (!dryRun) {
        await disconnectDatabase();
      }
    }
  })();
}
