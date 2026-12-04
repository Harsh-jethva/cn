import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const STRICT = process.argv.includes('--strict');

function readJson(relPath) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing file: ${relPath}`);
  }
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function hasProvenance(props) {
  if (!props || typeof props !== 'object') return false;
  if (props.provenance && typeof props.provenance === 'object') {
    return Boolean(props.provenance.source && props.provenance.verificationStatus);
  }
  return Boolean(props.source && props.verificationStatus);
}

const buildingsGeo = readJson('tools/charusat-gis/processed/reconciliation/canonical_buildings.geojson');
const nodesGeo = readJson('tools/charusat-gis/processed/graph/planarized/planarized-nodes.geojson');
const edgesGeo = readJson('tools/charusat-gis/processed/graph/planarized/planarized-edges.geojson');
const gatesGeo = readJson('tools/charusat-gis/processed/reconciliation/gates.geojson');
const componentsJson = readJson('tools/charusat-gis/processed/graph/planarized/planarized-components.json');
const registryJson = readJson('tools/charusat-gis/output/zero-survey-audit/facility-capability-registry.json');
const starterBuildings = readJson('data/campus/buildings.json');
const starterEntrances = readJson('data/campus/entrances.json');

const buildingFeatures = buildingsGeo.features ?? [];
const nodeFeatures = nodesGeo.features ?? [];
const edgeFeatures = edgesGeo.features ?? [];
const gateFeatures = gatesGeo.features ?? [];
const components = componentsJson.componentsBreakdown ?? [];
const registryFacilities = registryJson.facilities ?? [];

let strictErrors = 0;

console.log(`=== PHASE 0 READ-ONLY GIS VALIDATION (strict=${STRICT}) ===`);
console.log(`Buildings: ${buildingFeatures.length} (expected 22)`);
console.log(`Nodes:     ${nodeFeatures.length} (expected 88)`);
console.log(`Edges:     ${edgeFeatures.length} (expected 108)`);
console.log(`Gates:     ${gateFeatures.length} (expected 3)`);
console.log(`Components:${components.length} (connectedComponentsCount=${componentsJson.connectedComponentsCount}, expected 2)`);

if (
  buildingFeatures.length !== 22 ||
  nodeFeatures.length !== 88 ||
  edgeFeatures.length !== 108 ||
  gateFeatures.length !== 3 ||
  components.length !== 2
) {
  strictErrors++;
}

// Provenance checks
const missingProv = {
  buildings: buildingFeatures.filter((f) => !hasProvenance(f.properties)).map((f) => f.properties?.canonicalLocationId || 'UNKNOWN'),
  nodes: nodeFeatures.filter((f) => !hasProvenance(f.properties)).map((f) => f.properties?.nodeId || 'UNKNOWN'),
  edges: edgeFeatures.filter((f) => !hasProvenance(f.properties)).map((f) => f.properties?.edgeId || 'UNKNOWN'),
  gates: gateFeatures.filter((f) => !hasProvenance(f.properties)).map((f) => f.properties?.gateId || f.properties?.id || 'UNKNOWN'),
};

console.log('\n--- Provenance Check ---');
for (const [layer, missing] of Object.entries(missingProv)) {
  if (missing.length > 0) strictErrors += missing.length;
  console.log(`${layer}: ${missing.length} missing provenance${missing.length ? ` -> ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ' ...' : ''}` : ' (OK)'}`);
}

// Capability registry check
const canonicalIds = new Set(buildingFeatures.map((f) => f.properties?.canonicalLocationId));
const regById = new Map(registryFacilities.map((f) => [f.facilityId, f]));

let reachableCount = 0;
let blockedCount = 0;
const statusBreakdown = {};
for (const fac of registryFacilities) {
  const st = fac.capabilityStatus || 'UNKNOWN';
  statusBreakdown[st] = (statusBreakdown[st] || 0) + 1;
  if (st.startsWith('REACHABLE_')) reachableCount++;
  else if (st.startsWith('BLOCKED_')) blockedCount++;
}

console.log('\n--- Capability Registry Check ---');
console.log(`Registry total: ${registryFacilities.length}, Reachable: ${reachableCount} (expected 9), Blocked: ${blockedCount} (expected 13)`);
console.log('Status breakdown:', JSON.stringify(statusBreakdown));

const missingInRegistry = [...canonicalIds].filter((id) => !regById.has(id));
const extraInRegistry = [...regById.keys()].filter((id) => !canonicalIds.has(id));
if (missingInRegistry.length > 0 || extraInRegistry.length > 0 || reachableCount !== 9 || blockedCount !== 13) {
  strictErrors++;
}
console.log(`Missing in registry: ${missingInRegistry.length}, Extra in registry: ${extraInRegistry.length}`);

// Extract CANONICAL_FACILITY_MAP entries from navigation.api.ts
const navApiSource = fs.readFileSync(path.join(ROOT, 'apps/mobile/src/services/navigation.api.ts'), 'utf8');
const mapBlockMatch = navApiSource.match(/const CANONICAL_FACILITY_MAP:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\};/);
const canonicalMap = {};
if (mapBlockMatch) {
  const pairRegex = /['"]?([a-zA-Z0-9_-]+)['"]?\s*:\s*'([^']+)'/g;
  let m;
  while ((m = pairRegex.exec(mapBlockMatch[1])) !== null) {
    canonicalMap[m[1].toLowerCase()] = m[2];
  }
}

function resolveWithMobileLogic(id) {
  if (!id) return null;
  if (id.startsWith('CHARUSAT-LOC-')) return id;
  if (canonicalMap[id.toLowerCase()]) return canonicalMap[id.toLowerCase()];
  if (id.startsWith('bldg_') || id.startsWith('bldg-')) {
    return `CHARUSAT-LOC-${id.replace(/^bldg[-_]/, '').toUpperCase()}`;
  }
  return id;
}

console.log('\n--- Starter Dataset (data/campus/buildings.json) ID Resolution ---');
for (const b of starterBuildings) {
  const resolved = resolveWithMobileLogic(b.id);
  const exists = canonicalIds.has(resolved);
  if (!exists) strictErrors++;
  console.log(`  ${b.id} (${b.code}) -> ${resolved} | in canonical_buildings: ${exists}`);
}

console.log('\n--- Starter Entrances (data/campus/entrances.json) buildingId Resolution ---');
let unresolvedEntrances = 0;
for (const e of starterEntrances) {
  const resolved = resolveWithMobileLogic(e.buildingId);
  const exists = canonicalIds.has(resolved);
  if (!exists) {
    unresolvedEntrances++;
    strictErrors++;
    console.log(`  UNRESOLVED entrance ${e.id}: buildingId=${e.buildingId} -> ${resolved}`);
  }
}
console.log(`Total starter entrances checked: ${starterEntrances.length} (unresolved: ${unresolvedEntrances})`);

console.log('\n--- seed.ts Facility & Event Venue ID Resolution ---');
const seedFacilities = [
  { id: 'fac-cspit-ce-lab', buildingId: 'bldg-cspit-001' },
  { id: 'fac-central-library', buildingId: 'bldg-cspit-001' },
  { id: 'fac-campus-food-court', buildingId: null },
  { id: 'fac-sports-pavilion', buildingId: null },
  { id: 'fac-depstar-research-lab', buildingId: 'bldg-depstar-001' },
];
for (const fac of seedFacilities) {
  const resolved = fac.buildingId ? resolveWithMobileLogic(fac.buildingId) : null;
  const exists = resolved ? canonicalIds.has(resolved) : false;
  if (!exists) strictErrors++;
  console.log(`  Facility ${fac.id} (buildingId=${fac.buildingId ?? 'MISSING'}) -> ${resolved ?? 'UNRESOLVED'} | valid=${exists}`);
}
const seedEvents = [{ id: 'evt-techfest-2026', locationId: 'bldg-cspit-001' }];
for (const evt of seedEvents) {
  const resolved = resolveWithMobileLogic(evt.locationId);
  const exists = canonicalIds.has(resolved);
  if (!exists) strictErrors++;
  console.log(`  Event ${evt.id} (locationId=${evt.locationId}) -> ${resolved} | valid=${exists}`);
}

console.log('\n--- CANONICAL_FACILITY_MAP (All 34 Checks) ---');
const entries = Object.entries(canonicalMap);
entries.forEach(([k, v], idx) => {
  const ok = canonicalIds.has(v);
  if (!ok) strictErrors++;
  console.log(`  [${String(idx + 1).padStart(2, '0')}/${entries.length}] ${ok ? 'PASS' : 'FAIL'}: ${k} -> ${v}`);
});

console.log(`\nStrict validation errors: ${strictErrors}`);
if (STRICT && strictErrors > 0) {
  console.error('STRICT MODE FAILED: unresolved IDs or missing provenance detected.');
  process.exit(1);
}
