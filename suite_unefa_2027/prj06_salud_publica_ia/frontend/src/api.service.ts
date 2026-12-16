import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { io } from 'socket.io-client';
import { BehaviorSubject, Observable } from 'rxjs';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';
export type SupplyStatus = 'available' | 'limited' | 'unavailable' | 'unknown';

export interface OnCall {
  active: boolean;
  schedule: string;
  specialties: string[];
  phone?: string;
  updatedAt?: string;
}

export interface Facility {
  _id: string;
  name: string;
  parish: string;
  type: string;
  address: string;
  location: { type: 'Point'; coordinates: [number, number] };
  openingHours: string[];
  activeOnCallSpecialties: string[];
  onCall: OnCall;
  services: string[];
  emergencyCenter: boolean;
  dataQuality: 'verified' | 'unverified';
  locationPrecision: 'verified' | 'approximate';
  contact?: string;
  phone?: string;
}

export interface Supply {
  _id: string;
  name: string;
  category: string;
  facilityId: string;
  facilityName: string;
  quantity: number;
  unit: string;
  status: SupplyStatus;
  traceCode: string;
  lot: string;
  expiresAt?: string;
  lastCountedAt?: string;
}

export interface SupplyVerification {
  traceCode: string;
  name: string;
  category: string;
  status: SupplyStatus;
  quantity: number;
  unit: string;
  lot: string;
  expiresAt?: string;
  facilityId: string;
  facilityName: string;
  lastCountedAt?: string;
  updatedAt?: string;
  qrPayload: string;
}

export interface OrientationSource {
  title: string;
  source: string;
}

export interface OrientationResponse {
  emergency: boolean;
  blocked?: boolean;
  response: string;
  disclaimer: string;
  sources?: OrientationSource[];
  facilityPriority?: string;
  mode?: string;
}

export interface SafetyInfo {
  disclaimer: string;
  referralHospital: string;
  emergencyContacts: string;
  rules: string[];
}

export interface PublicAlert {
  id: string;
  parish: string;
  symptomCategory: string;
  count: number;
  radiusMeters: number;
  windowHours: number;
  similarityThreshold: number;
  issuedAt: string;
  recommendation: string;
  disclaimer: string;
}

export interface ReportInput {
  symptomCategory: string;
  text: string;
  coordinates: [number, number];
  parish: string;
}

export interface ReportResult {
  accepted: boolean;
  emergency?: boolean;
  response?: string;
  disclaimer?: string;
  alert: PublicAlert | null;
  clusterCount?: number;
  minimumReports?: number;
}

export interface RadarStats {
  windowHours: number;
  totalReports: number;
  byParish: Array<{ parish: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
  radarRule: { minimumReports: number; similarityThreshold: number; radiusMeters: number; windowHours: number };
  privacy: string;
  disclaimer: string;
}

export interface CatalogSummary {
  facilities: number;
  activeOnCall: number;
  supplies: number;
  availableSupplies: number;
  protocols: number;
  byParish: Array<{ parish: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  dataQualityNote: string;
}

export interface FacilityFilters {
  parish?: string;
  type?: string;
  onCall?: boolean;
  longitude?: number;
  latitude?: number;
  radiusMeters?: number;
  q?: string;
}

export interface SupplyFilters {
  category?: string;
  status?: string;
  facilityId?: string;
  q?: string;
}

export interface ProtocolHit {
  title: string;
  topic: string;
  content: string;
  source: string;
  score: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';
  private readonly socket = io('/radar', {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1500,
  });
  private readonly incoming = new BehaviorSubject<PublicAlert[]>([]);
  private readonly connection = new BehaviorSubject<ConnectionState>('connecting');

  readonly alerts$ = this.incoming.asObservable();
  readonly connection$ = this.connection.asObservable();

  constructor() {
    this.socket.on('connect', () => this.connection.next('connected'));
    this.socket.on('disconnect', () => this.connection.next('disconnected'));
    this.socket.on('connect_error', () => this.connection.next('disconnected'));
    this.socket.on('epidemiological-alert', (alert: PublicAlert) => {
      this.incoming.next([alert, ...this.incoming.value].slice(0, 20));
    });
  }

  orient(text: string) {
    return this.http.post<OrientationResponse>(`${this.base}/orientation`, { text });
  }

  safety() {
    return this.http.get<SafetyInfo>(`${this.base}/orientation/safety`);
  }

  facilities(filters: FacilityFilters = {}): Observable<Facility[]> {
    return this.http.get<Facility[]>(`${this.base}/facilities`, { params: this.toParams(filters) });
  }

  facility(id: string) {
    return this.http.get<{ facility: Facility; supplies: Supply[] }>(`${this.base}/facilities/${id}`);
  }

  supplies(filters: SupplyFilters = {}): Observable<Supply[]> {
    return this.http.get<Supply[]>(`${this.base}/supplies`, { params: this.toParams(filters) });
  }

  verifyQr(code: string) {
    return this.http.get<SupplyVerification>(`${this.base}/supplies/verify`, { params: new HttpParams().set('code', code) });
  }

  qrUrl(code: string): string {
    return `${this.base}/supplies/qr?code=${encodeURIComponent(code)}`;
  }

  protocols(q: string) {
    return this.http.get<ProtocolHit[]>(`${this.base}/protocols/search`, { params: new HttpParams().set('q', q) });
  }

  report(report: ReportInput) {
    return this.http.post<ReportResult>(`${this.base}/reports`, report);
  }

  stats() {
    return this.http.get<RadarStats>(`${this.base}/reports/stats`);
  }

  summary() {
    return this.http.get<CatalogSummary>(`${this.base}/catalog/summary`);
  }

  private toParams(filters: object): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        if (value !== '') params = params.set(key, String(value));
      }
    }
    return params;
  }
}
