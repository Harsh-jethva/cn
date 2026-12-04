import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { startServer } from '../src/server.js';
import * as dbModule from '../src/config/db.js';

describe('Server Lifecycle & Database Dependency Tests', { timeout: 15000 }, () => {
  let mongoServer: MongoMemoryServer | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = null;
    }
  });

  it('1. connects to MongoDB successfully before starting HTTP server', async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    const connectSpy = vi.spyOn(dbModule, 'connectDatabase');

    const server = await startServer(0, '127.0.0.1', uri);

    expect(connectSpy).toHaveBeenCalledWith(uri);
    expect(mongoose.connection.readyState).toBe(1); // 1 = Connected

    const res = await request(server).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('2. database connection failure prevents server startup and exits non-zero', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);

    // Provide invalid MongoDB URI to trigger connection failure
    const invalidUri = 'mongodb://127.0.0.1:1/invalid_db_port?serverSelectionTimeoutMS=500';

    await startServer(0, '127.0.0.1', invalidUri);

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(mongoose.connection.readyState).not.toBe(1);
  });

  it('3. graceful shutdown disconnects MongoDB on SIGTERM', async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    const disconnectSpy = vi.spyOn(dbModule, 'disconnectDatabase');
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);

    const server = await startServer(0, '127.0.0.1', uri);
    expect(mongoose.connection.readyState).toBe(1);

    // Emit SIGTERM signal
    process.emit('SIGTERM');

    // Wait briefly for async shutdown handlers
    await new Promise((r) => setTimeout(r, 200));

    expect(disconnectSpy).toHaveBeenCalled();
    expect(exitSpy).toHaveBeenCalledWith(0);
  });
});
