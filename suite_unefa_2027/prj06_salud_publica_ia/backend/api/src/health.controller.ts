import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, STATES } from 'mongoose';

@Controller()
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get('health')
  status() {
    const database = this.connection.readyState === STATES.connected ? 'connected' : 'unavailable';
    return {
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'coro-salud-api',
      database,
      databaseName: this.connection.name,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  index() {
    return {
      service: 'Coro Salud Pública IA',
      version: '1.0.0',
      region: 'Municipio Miranda (Coro) y eje Coro-La Vela, estado Falcón, Venezuela',
      safety: 'Orientación preventiva sin diagnósticos, recetas ni dosis. Emergencias: 911 / 171.',
      endpoints: {
        health: 'GET /api/health',
        facilities: 'GET /api/v1/facilities?parish=&type=&onCall=&longitude=&latitude=&radiusMeters=',
        facility: 'GET /api/v1/facilities/:id',
        supplies: 'GET /api/v1/supplies?category=&status=&facilityId=&q=',
        verifySupply: 'GET /api/v1/supplies/verify?code=',
        supplyQr: 'GET /api/v1/supplies/qr?code=',
        summary: 'GET /api/v1/catalog/summary',
        orientation: 'POST /api/v1/orientation',
        safety: 'GET /api/v1/orientation/safety',
        protocols: 'GET /api/v1/protocols/search?q=',
        reports: 'POST /api/v1/reports',
        reportStats: 'GET /api/v1/reports/stats',
        radar: 'Socket.IO namespace /radar, event epidemiological-alert',
      },
    };
  }
}
