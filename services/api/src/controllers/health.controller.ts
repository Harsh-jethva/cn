import { Request, Response } from 'express';

export function getHealthStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: {
      status: 'UP',
      service: 'CampusNav API',
      targetCampus: 'CHARUSAT',
      version: '0.1.0',
      uptimeSeconds: process.uptime(),
      timestamp: new Date().toISOString(),
    },
    timestamp: new Date().toISOString(),
  });
}
