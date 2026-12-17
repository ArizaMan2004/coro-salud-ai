/** Tipos de la API de Coro Salud IA (ver infra-docs/00-global/contratos-dominios/API-CONTRATOS.md). */

export interface ApiOk<T> {
  ok: true;
  data: T;
  count?: number;
}

/** Formato oficial de error de la API: { message, code } + ayudas para la persona. */
export interface ApiErrorBody {
  ok: false;
  message: string;
  code: string;
  suggestion?: string;
  details?: Array<{ field: string; message: string }>;
}

export interface LatLng {
  lat: number;
  lng: number;
}

/* ───────── Centros ───────── */

export type CenterType = 'AMBULATORIO_TIPO_I' | 'AMBULATORIO_TIPO_II' | 'AMBULATORIO_TIPO_III' | 'CDI' | 'HOSPITAL';
export type Specialty =
  | 'MEDICINA_GENERAL'
  | 'PEDIATRIA'
  | 'GINECO_OBSTETRICIA'
  | 'TRAUMATOLOGIA'
  | 'EMERGENCIA'
  | 'NEBULIZACION'
  | 'VACUNACION'
  | 'CONTROL_PRENATAL'
  | 'ODONTOLOGIA'
  | 'LABORATORIO';
export type Parish = 'SANTA_ANA' | 'SAN_ANTONIO' | 'SAN_GABRIEL' | 'GUZMAN_GUILLERMO' | 'LA_VELA_DE_CORO';
export type GuardState = 'ACTIVA' | 'PROGRAMADA' | 'SUSPENDIDA';

export interface ActiveGuard {
  id: string;
  specialty: Specialty;
  startsAt: string;
  endsAt: string;
  notes?: string;
}

export interface OpeningHour {
  day: number;
  open: string;
  close: string;
}

export interface Ambulatory {
  id: string;
  code: string;
  name: string;
  type: CenterType;
  municipality: 'MIRANDA' | 'COLINA';
  parish: Parish;
  address?: string;
  phone?: string;
  location: LatLng;
  services: Specialty[];
  openingHours: OpeningHour[];
  status: boolean;
  openNow: boolean;
  withinOpeningHours: boolean;
  activeGuards: ActiveGuard[];
  lastReportedAt: string | null;
  possiblyOutdated: boolean;
  isDemoData: boolean;
  distanceMeters?: number;
}

export interface ScheduledGuard {
  id: string;
  specialty: Specialty;
  startsAt: string;
  endsAt: string;
  guardState: GuardState;
  notes?: string;
}

export interface AmbulatoryDetail extends Ambulatory {
  /** Guardias vigentes y futuras (incluye las de las últimas 24 h). */
  guards: ScheduledGuard[];
  stock: StockItem[];
}

export interface AmbulatoryFilters {
  lat?: number;
  lng?: number;
  maxDistance?: number;
  specialty?: Specialty | '';
  parish?: Parish | '';
  type?: CenterType | '';
  openNow?: boolean;
  limit?: number;
}

/* ───────── Insumos ───────── */

export type SupplyCategory =
  | 'VACUNA'
  | 'SUERO'
  | 'ANTIOFIDICO'
  | 'MEDICAMENTO_ESENCIAL'
  | 'MEDICAMENTO_CRONICO'
  | 'INSUMO_NEBULIZACION'
  | 'MATERIAL_CURACION';
export type StockState = 'DISPONIBLE' | 'BAJO' | 'AGOTADO';

export interface Supply {
  id: string;
  code: string;
  name: string;
  category: SupplyCategory;
  presentation?: string;
  requiresPrescription: boolean;
}

export interface StockItem {
  supply: Supply;
  quantity: number;
  lowStockThreshold: number;
  stockState: StockState;
  expiresAt?: string;
  reportedAt?: string;
}

export interface AvailabilityResult {
  supply: Supply;
  stockState: StockState;
  quantity: number;
  reportedAt?: string;
  center: Ambulatory;
}

export interface AvailabilityResponse {
  ok: true;
  supplies: Supply[];
  results: AvailabilityResult[];
}

export interface AvailabilityFilters {
  q?: string;
  supplyId?: string;
  category?: SupplyCategory | '';
  includeOutOfStock?: boolean;
  lat?: number;
  lng?: number;
  maxDistance?: number;
  limit?: number;
}

/* ───────── Motor multi-agente ───────── */

export type Intent =
  | 'ORIENTACION_SINTOMAS'
  | 'BUSCAR_CENTRO'
  | 'BUSCAR_INSUMO'
  | 'REPORTAR_SINTOMAS'
  | 'EMERGENCIA'
  | 'FUERA_DE_ALCANCE';

export interface DispatchRequest {
  message: string;
  location?: LatLng;
  intentHint?: Exclude<Intent, 'EMERGENCIA'>;
}

export interface RecommendedCenter {
  ambulatoryId: string;
  name: string;
  type: string;
  distanceMeters?: number;
  openNow: boolean;
  activeGuards: string[];
  possiblyOutdated: boolean;
}

export interface DispatchResponse {
  intent: Intent;
  message: string;
  redFlag: boolean;
  redFlags: Array<{ id: string; label: string }>;
  recommendedCenters: RecommendedCenter[];
  supplies: Array<{
    supply: string;
    stockState: StockState;
    requiresPrescription: boolean;
    center: string;
    ambulatoryId: string;
    distanceMeters?: number;
  }>;
  sources: Array<{ documentId: string; title: string; source: string; isDemo: boolean }>;
  needsLocation: boolean;
  alert: EpidemicAlert | null;
  disclaimer: string;
  mode: 'local' | 'anthropic';
  latencyMs: number;
}

export interface SafetyInfo {
  disclaimer: string;
  referralHospital: string;
  emergencyContacts: string;
  redFlagsVersion: string;
  redFlags: Array<{ id: string; label: string }>;
  prohibitedOutputs: Array<{ id: string; label: string }>;
  radar: RadarRule;
}

export type ProtocolCategory =
  | 'TRIAJE'
  | 'PEDIATRIA'
  | 'ENFERMEDADES_VECTORIALES'
  | 'GASTROINTESTINAL'
  | 'RESPIRATORIO'
  | 'MATERNO_INFANTIL'
  | 'VACUNACION'
  | 'ACCIDENTES_OFIDICOS'
  | 'CRONICOS';

export interface ProtocolDocument {
  id: string;
  title: string;
  source: string;
  category: ProtocolCategory;
  version?: string;
  documentState: string;
  chunkCount: number;
  isDemo: boolean;
  createdAt: string;
}

/* ───────── Radar ───────── */

export type SymptomCategory = 'FEBRIL' | 'GASTROINTESTINAL' | 'RESPIRATORIO' | 'ERUPTIVO' | 'OTRO';
export type AlertState = 'ACTIVA' | 'EN_SEGUIMIENTO' | 'CERRADA' | 'DESCARTADA';
export type AgeRange = '0-4' | '5-14' | '15-29' | '30-59' | '60+' | 'NO_INDICA';

export interface RadarRule {
  minReports: number;
  minSimilarity: number;
  radiusMeters: number;
  windowHours: number;
}

export interface EpidemicAlert {
  id: string;
  symptomCategory: SymptomCategory;
  parish: Parish;
  centroid: LatLng;
  radiusMeters: number;
  reportCount: number;
  affectedEstimate: number;
  avgSimilarity: number;
  topConcepts: string[];
  severity: 'PREVENTIVA' | 'ALTA';
  alertState: AlertState;
  windowStart: string;
  windowEnd: string;
  recommendation: string;
  disclaimer: string;
  createdAt: string;
  updatedAt: string;
  reportIds?: string[];
  history?: Array<{ alertState: AlertState; note?: string; at: string }>;
}

export interface RadarStats {
  windowHours: number;
  total: number;
  byParish: Partial<Record<Parish, number>>;
  byCategory: Partial<Record<SymptomCategory, number>>;
  activeAlerts: number;
  rule: RadarRule;
  disclaimer: string;
}

export interface ReportRequest {
  text: string;
  location: LatLng;
  ageRange?: AgeRange;
  affectedCount?: number;
  source?: 'WEB' | 'MOVIL';
}

export interface ReportResponse {
  accepted: boolean;
  emergency: boolean;
  symptomCategory?: SymptomCategory;
  parish?: Parish;
  clusterSize?: number;
  alert?: EpidemicAlert | null;
  redFlags?: Array<{ id: string; label: string }>;
  message: string;
  disclaimer: string;
}

/* ───────── Sesión ───────── */

export type Role = 'coordinador_ambulatorio' | 'epidemiologo' | 'admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  ambulatoryId: string | null;
  status: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface GuardInput {
  specialty: Specialty;
  startsAt: string;
  endsAt: string;
  guardState: GuardState;
  notes?: string;
}

/* ───────── Jornadas y conector de avisos ───────── */

export type CampaignType = 'VACUNACION' | 'CONTROL_PRENATAL' | 'FUMIGACION' | 'DESPARASITACION' | 'OTRA';
export type CampaignState = 'PROGRAMADA' | 'EN_CURSO' | 'FINALIZADA' | 'CANCELADA';

export interface Campaign {
  id: string;
  type: CampaignType;
  title: string;
  description?: string;
  ambulatory: { id: string; name: string } | null;
  place?: string;
  parishes: Parish[];
  startsAt: string;
  endsAt: string;
  targetGroup?: string;
  campaignState: CampaignState;
  notifiedAt: string | null;
  relatedAlertId: string | null;
  isDemoData: boolean;
}

export interface CampaignInput {
  type: CampaignType;
  title: string;
  description?: string;
  ambulatoryId?: string;
  place?: string;
  parishes: Parish[];
  startsAt: string;
  endsAt: string;
  targetGroup?: string;
  notify?: boolean;
}

export interface DispatchSummary {
  committees: number;
  notifications: number;
  sent: number;
  simulated: number;
  failed: number;
}

export type Channel = 'TELEGRAM' | 'EMAIL' | 'WEBHOOK' | 'REGISTRO';
export type NotificationKind = 'ALERTA' | 'JORNADA' | 'AVISO';
export type NotificationState = 'PENDIENTE' | 'ENVIADO' | 'SIMULADO' | 'FALLIDO';

export interface CommitteeContact {
  channel: Channel;
  target: string;
  label?: string;
}

export interface Committee {
  id: string;
  name: string;
  parishes: Parish[];
  subscriptions: NotificationKind[];
  status: boolean;
  isDemoData: boolean;
  contacts: CommitteeContact[];
}

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  event: string;
  refId: string | null;
  committeeId: string;
  committeeName: string;
  parishes: Parish[];
  channel: Channel;
  target: string;
  title: string;
  message: string;
  notificationState: NotificationState;
  attempts: number;
  lastError?: string;
  sentAt?: string;
  createdAt: string;
}

export interface NotificationsResponse {
  ok: true;
  delivery: 'simulado' | 'real';
  totals: Partial<Record<NotificationState, number>>;
  data: NotificationItem[];
}

/* ───────── Comprobantes QR de entrega ───────── */

export interface DeliveryReceipt {
  id?: string;
  code?: string;
  qrPayload?: string;
  notes?: string;
  verifications?: number;
  deliveryState: 'VALIDA' | 'ANULADA';
  supply: { id: string; name: string; presentation?: string } | null;
  quantity: number;
  center: { id: string; name: string; parish: Parish } | null;
  deliveredAt: string;
  voidReason?: string;
}

export interface DeliveryVerification {
  valid: boolean;
  message: string;
  delivery?: DeliveryReceipt;
}
