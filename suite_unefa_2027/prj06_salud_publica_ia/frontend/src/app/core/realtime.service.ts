import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import type { EpidemicAlert, StockStatus } from './api.models';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';

export interface SupplyUpdate {
  ambulatoryId: string;
  supplyId: string;
  status: StockStatus;
  quantity: number;
  reportedAt: string;
}

export interface AmbulatoryUpdate {
  id: string;
  openNow: boolean;
}

/** Conexión Socket.IO única para toda la app (eventos en context/api_contracts.md). */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly socket: Socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });

  readonly connection = signal<ConnectionState>('connecting');
  /** Última alerta nueva (para avisos globales). */
  readonly latestAlert = signal<EpidemicAlert | null>(null);

  readonly alertCreated$ = new Subject<EpidemicAlert>();
  readonly alertUpdated$ = new Subject<EpidemicAlert>();
  readonly supplyUpdated$ = new Subject<SupplyUpdate>();
  readonly ambulatoryUpdated$ = new Subject<AmbulatoryUpdate>();
  readonly campaignUpdated$ = new Subject<{ id: string; status: string }>();
  readonly notificationsDispatched$ = new Subject<{ kind: string; event: string; notifications: number }>();

  constructor() {
    this.socket.on('connect', () => this.connection.set('connected'));
    this.socket.on('disconnect', () => this.connection.set('disconnected'));
    this.socket.on('connect_error', () => this.connection.set('disconnected'));
    this.socket.on('epidemic:alert', (alert: EpidemicAlert) => {
      this.latestAlert.set(alert);
      this.alertCreated$.next(alert);
    });
    this.socket.on('epidemic:alert:updated', (alert: EpidemicAlert) => this.alertUpdated$.next(alert));
    this.socket.on('supply:updated', (u: SupplyUpdate) => this.supplyUpdated$.next(u));
    this.socket.on('ambulatory:updated', (u: AmbulatoryUpdate) => this.ambulatoryUpdated$.next(u));
    this.socket.on('campaign:updated', (c: { id: string; status: string }) => this.campaignUpdated$.next(c));
    this.socket.on('notifications:dispatched', (n: { kind: string; event: string; notifications: number }) => this.notificationsDispatched$.next(n));
  }

  dismissLatestAlert(): void {
    this.latestAlert.set(null);
  }
}
