import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import type {
  Ambulatory,
  AmbulatoryDetail,
  AmbulatoryFilters,
  ApiErrorBody,
  ApiOk,
  AvailabilityFilters,
  AvailabilityResponse,
  DispatchRequest,
  DispatchResponse,
  EpidemicAlert,
  AlertState,
  GuardInput,
  LatLng,
  LoginResponse,
  ProtocolCategory,
  ProtocolDocument,
  RadarStats,
  ReportRequest,
  ReportResponse,
  SafetyInfo,
  Specialty,
  StockItem,
  Supply,
  User,
  Campaign,
  CampaignInput,
  CampaignState,
  Committee,
  CommitteeContact,
  DispatchSummary,
  NotificationKind,
  NotificationsResponse,
  NotificationState,
  NotificationItem,
  Parish,
  DeliveryReceipt,
  DeliveryVerification,
} from './api.models';

/** Base de la API desde environment (política: nada de URLs fijas en el código). */
const BASE = environment.apiUrl;

/** Convierte un objeto de filtros en HttpParams, omitiendo vacíos. */
function toParams(filters: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue;
    params = params.set(key, String(value));
  }
  return params;
}

const unwrap = <T>() => map((res: ApiOk<T>) => res.data);

/** Acceso HTTP tipado a la API. Toda respuesta llega como { ok, data }. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  /* Centros */
  ambulatories(filters: AmbulatoryFilters = {}): Observable<Ambulatory[]> {
    return this.http.get<ApiOk<Ambulatory[]>>(`${BASE}/ambulatories`, { params: toParams(filters) }).pipe(unwrap());
  }

  nearest(location: LatLng, specialty?: Specialty | ''): Observable<Ambulatory[]> {
    return this.http
      .get<ApiOk<Ambulatory[]>>(`${BASE}/ambulatories/nearest`, { params: toParams({ ...location, specialty }) })
      .pipe(unwrap());
  }

  ambulatory(id: string): Observable<AmbulatoryDetail> {
    return this.http.get<ApiOk<AmbulatoryDetail>>(`${BASE}/ambulatories/${id}`).pipe(unwrap());
  }

  supplies(): Observable<Supply[]> {
    return this.http.get<ApiOk<Supply[]>>(`${BASE}/ambulatories/supplies`).pipe(unwrap());
  }

  availability(filters: AvailabilityFilters): Observable<AvailabilityResponse> {
    return this.http.get<AvailabilityResponse>(`${BASE}/ambulatories/supplies/availability`, { params: toParams(filters) });
  }

  replaceGuards(ambulatoryId: string, guards: GuardInput[]): Observable<Ambulatory> {
    return this.http.put<ApiOk<Ambulatory>>(`${BASE}/ambulatories/${ambulatoryId}/guards`, { guards }).pipe(unwrap());
  }

  updateStock(
    ambulatoryId: string,
    items: Array<{ supplyId: string; quantity: number; lowStockThreshold?: number }>,
  ): Observable<StockItem[]> {
    return this.http.put<ApiOk<StockItem[]>>(`${BASE}/ambulatories/${ambulatoryId}/stock`, { items }).pipe(unwrap());
  }

  /* Motor multi-agente */
  dispatch(request: DispatchRequest): Observable<DispatchResponse> {
    return this.http.post<ApiOk<DispatchResponse>>(`${BASE}/ai/dispatch`, request).pipe(unwrap());
  }

  safety(): Observable<SafetyInfo> {
    return this.http.get<ApiOk<SafetyInfo>>(`${BASE}/ai/safety`).pipe(unwrap());
  }

  protocols(): Observable<ProtocolDocument[]> {
    return this.http.get<ApiOk<ProtocolDocument[]>>(`${BASE}/ai/protocols`).pipe(unwrap());
  }

  createProtocol(body: { title: string; source: string; category: ProtocolCategory; version?: string; text: string }) {
    return this.http
      .post<ApiOk<{ id: string; title: string; documentState: string; chunkCount: number }>>(`${BASE}/ai/protocols`, body)
      .pipe(unwrap());
  }

  retireProtocol(id: string) {
    return this.http.delete<ApiOk<{ id: string; documentState: string; status: boolean }>>(`${BASE}/ai/protocols/${id}`).pipe(unwrap());
  }

  /* Radar */
  alerts(filters: { alertState?: AlertState | ''; limit?: number } = {}): Observable<EpidemicAlert[]> {
    return this.http.get<ApiOk<EpidemicAlert[]>>(`${BASE}/epidemic-alerts`, { params: toParams(filters) }).pipe(unwrap());
  }

  radarStats(): Observable<RadarStats> {
    return this.http.get<ApiOk<RadarStats>>(`${BASE}/epidemic-alerts/stats`).pipe(unwrap());
  }

  report(body: ReportRequest): Observable<ReportResponse> {
    return this.http.post<ApiOk<ReportResponse>>(`${BASE}/epidemic-alerts/reports`, body).pipe(unwrap());
  }

  updateAlertState(id: string, status: AlertState, note?: string): Observable<EpidemicAlert> {
    return this.http.patch<ApiOk<EpidemicAlert>>(`${BASE}/epidemic-alerts/${id}`, { alertState: status, note }).pipe(unwrap());
  }

  /* Jornadas */
  campaigns(filters: { parish?: Parish | ''; includePast?: boolean; limit?: number } = {}): Observable<Campaign[]> {
    return this.http.get<ApiOk<Campaign[]>>(`${BASE}/campaigns`, { params: toParams(filters) }).pipe(unwrap());
  }

  createCampaign(body: CampaignInput) {
    return this.http
      .post<ApiOk<{ campaign: Campaign; notifications: DispatchSummary | null }>>(`${BASE}/campaigns`, body)
      .pipe(unwrap());
  }

  updateCampaignState(id: string, status: CampaignState) {
    return this.http
      .patch<ApiOk<{ campaign: Campaign; notifications: DispatchSummary | null }>>(`${BASE}/campaigns/${id}`, { campaignState: status })
      .pipe(unwrap());
  }

  notifyCampaign(id: string) {
    return this.http.post<ApiOk<{ notifications: DispatchSummary }>>(`${BASE}/campaigns/${id}/notify`, {}).pipe(unwrap());
  }

  /* Comités y avisos */
  committees(): Observable<Committee[]> {
    return this.http.get<ApiOk<Committee[]>>(`${BASE}/committees`).pipe(unwrap());
  }

  createCommittee(body: { name: string; parishes: Parish[]; contacts: CommitteeContact[]; subscriptions: NotificationKind[] }) {
    return this.http.post<ApiOk<Committee>>(`${BASE}/committees`, body).pipe(unwrap());
  }

  setCommitteeActive(id: string, isActive: boolean) {
    return this.http.patch<ApiOk<Committee>>(`${BASE}/committees/${id}`, { status: isActive }).pipe(unwrap());
  }

  notifications(filters: { notificationState?: NotificationState | ''; kind?: NotificationKind | ''; limit?: number } = {}) {
    return this.http.get<NotificationsResponse>(`${BASE}/notifications`, { params: toParams(filters) });
  }

  broadcast(body: { parishes: Parish[]; title: string; message: string }) {
    return this.http.post<ApiOk<DispatchSummary>>(`${BASE}/notifications/broadcast`, body).pipe(unwrap());
  }

  retryNotification(id: string) {
    return this.http.post<ApiOk<NotificationItem>>(`${BASE}/notifications/${id}/retry`, {}).pipe(unwrap());
  }

  /* Comprobantes QR de entrega */
  deliveries(ambulatoryId: string): Observable<DeliveryReceipt[]> {
    return this.http.get<ApiOk<DeliveryReceipt[]>>(`${BASE}/deliveries/ambulatory/${ambulatoryId}`).pipe(unwrap());
  }

  createDelivery(ambulatoryId: string, body: { supplyId: string; quantity: number; notes?: string }): Observable<DeliveryReceipt> {
    return this.http.post<ApiOk<DeliveryReceipt>>(`${BASE}/deliveries/ambulatory/${ambulatoryId}`, body).pipe(unwrap());
  }

  voidDelivery(id: string, reason: string): Observable<DeliveryReceipt> {
    return this.http.patch<ApiOk<DeliveryReceipt>>(`${BASE}/deliveries/${id}/void`, { reason }).pipe(unwrap());
  }

  verifyDelivery(code: string): Observable<DeliveryVerification> {
    return this.http.get<ApiOk<DeliveryVerification>>(`${BASE}/deliveries/verify/${encodeURIComponent(code)}`).pipe(unwrap());
  }

  /* Sesión */
  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<ApiOk<LoginResponse>>(`${BASE}/auth/login`, { email, password }).pipe(unwrap());
  }

  me(): Observable<User> {
    return this.http.get<ApiOk<User>>(`${BASE}/auth/me`).pipe(unwrap());
  }
}

/**
 * Traduce cualquier error HTTP a un mensaje humano en español
 * (Error_Handling_Human_UX_Skill: qué pasó y qué puede hacer la persona).
 */
export function humanError(err: unknown): { message: string; suggestion?: string; details?: string[] } {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        message: 'No hay conexión con el servidor de Coro Salud.',
        suggestion: 'Revisa tu conexión a internet e inténtalo de nuevo. Si es una emergencia, llama al 911 o al 171.',
      };
    }
    const body = err.error as Partial<ApiErrorBody> | null;
    if (body && body.ok === false && body.message) {
      return {
        message: body.message,
        suggestion: body.suggestion,
        details: body.details?.map((d) => d.message),
      };
    }
    if (err.status >= 500) {
      return { message: 'El servidor tuvo un problema inesperado.', suggestion: 'Intenta de nuevo en unos minutos.' };
    }
  }
  return { message: 'Ocurrió un problema inesperado.', suggestion: 'Recarga la página e inténtalo de nuevo.' };
}
