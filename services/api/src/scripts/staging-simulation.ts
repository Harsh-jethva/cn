import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedInitialDatabaseIfEmpty } from '../config/seed.js';
import { CampusRoutingService } from '../services/campus-routing.service.js';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4005;

async function runStagingSimulation() {
  console.info('[Staging Simulation] Booting in-memory MongoDB staging instance...');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();

  console.info(`[Staging Simulation] Connecting to database: ${mongoUri}`);
  await connectDatabase(mongoUri);

  console.info('[Staging Simulation] Seeding initial database fixtures...');
  await seedInitialDatabaseIfEmpty();

  console.info('[Staging Simulation] Initializing CampusRoutingService from GIS assets...');
  const { graph, registry } = CampusRoutingService.init();
  console.info(
    `[Staging Simulation] GIS Router initialized: ${graph.totalNodes} nodes, ${graph.totalEdges} edges, ${registry.getAllFacilities().length} facilities.`,
  );

  const app = createApp();
  const server = app.listen(PORT, '127.0.0.1', () => {
    console.info(`[Staging Simulation] Staging API Server listening at http://127.0.0.1:${PORT}`);
    console.info(`[Staging Simulation] Executing verify-staging.mjs against http://127.0.0.1:${PORT}...\n`);

    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../');
    const verifyScriptPath = path.resolve(rootDir, 'scripts/verify-staging.mjs');

    const child = spawn(process.execPath, [verifyScriptPath, `http://127.0.0.1:${PORT}`], {
      stdio: 'inherit',
      cwd: rootDir,
    });

    child.on('close', async (code) => {
      console.info(`\n[Staging Simulation] Verification exited with code: ${code}`);
      server.close();
      await disconnectDatabase();
      await mongoServer.stop();
      console.info('[Staging Simulation] Clean teardown complete.');
      process.exit(code ?? 0);
    });
  });
}

runStagingSimulation().catch((err) => {
  console.error('[Staging Simulation] Fatal error:', err);
  process.exit(1);
});
