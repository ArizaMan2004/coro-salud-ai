import { Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Namespace } from 'socket.io';

@WebSocketGateway({
  namespace: '/radar',
  cors: {
    origin: process.env.WEB_ORIGIN?.split(',').map(origin => origin.trim()).filter(Boolean) ?? ['http://localhost:4200', 'http://localhost:3001'],
    credentials: false,
  },
})
export class RadarGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RadarGateway.name);

  @WebSocketServer() private server!: Namespace;

  handleConnection(client: { id: string }) {
    this.logger.log(`Radar conectado: ${client.id}`);
    this.server?.emit('radar-status', { connected: true, clients: this.server.sockets.size, timestamp: new Date().toISOString() });
  }

  handleDisconnect(client: { id: string }) {
    this.logger.log(`Radar desconectado: ${client.id}`);
  }

  publish(alert: Record<string, unknown>) {
    this.server?.emit('epidemiological-alert', alert);
  }
}
