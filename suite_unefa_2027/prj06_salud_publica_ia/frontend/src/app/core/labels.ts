/** Etiquetas en español para los enums de la API (una sola fuente para todas las vistas). */
import type {
  AlertStatus,
  CenterType,
  Intent,
  Parish,
  ProtocolCategory,
  Role,
  Specialty,
  StockStatus,
  SupplyCategory,
  SymptomCategory,
} from './api.models';

export const SPECIALTY_LABEL: Record<Specialty, string> = {
  MEDICINA_GENERAL: 'Medicina general',
  PEDIATRIA: 'Pediatría',
  GINECO_OBSTETRICIA: 'Gineco-obstetricia',
  TRAUMATOLOGIA: 'Traumatología',
  EMERGENCIA: 'Emergencia',
  NEBULIZACION: 'Nebulización',
  VACUNACION: 'Vacunación',
  CONTROL_PRENATAL: 'Control prenatal',
  ODONTOLOGIA: 'Odontología',
  LABORATORIO: 'Laboratorio',
};

export const CENTER_TYPE_LABEL: Record<CenterType, string> = {
  AMBULATORIO_TIPO_I: 'Ambulatorio tipo I',
  AMBULATORIO_TIPO_II: 'Ambulatorio tipo II',
  AMBULATORIO_TIPO_III: 'Ambulatorio tipo III',
  CDI: 'CDI',
  HOSPITAL: 'Hospital',
};

export const PARISH_LABEL: Record<Parish, string> = {
  SANTA_ANA: 'Santa Ana',
  SAN_ANTONIO: 'San Antonio',
  SAN_GABRIEL: 'San Gabriel',
  GUZMAN_GUILLERMO: 'Guzmán Guillermo',
  LA_VELA_DE_CORO: 'La Vela de Coro',
};

export const SUPPLY_CATEGORY_LABEL: Record<SupplyCategory, string> = {
  VACUNA: 'Vacunas',
  SUERO: 'Sueros',
  ANTIOFIDICO: 'Antiofídico',
  MEDICAMENTO_ESENCIAL: 'Medicamentos esenciales',
  MEDICAMENTO_CRONICO: 'Medicamentos crónicos',
  INSUMO_NEBULIZACION: 'Nebulización',
  MATERIAL_CURACION: 'Material de curación',
};

export const STOCK_LABEL: Record<StockStatus, string> = {
  DISPONIBLE: 'Disponible',
  BAJO: 'Pocas unidades',
  AGOTADO: 'Agotado',
};

export const STOCK_BADGE: Record<StockStatus, string> = {
  DISPONIBLE: 'badge-soft-blue',
  BAJO: 'badge-soft-amber',
  AGOTADO: 'badge-soft-red',
};

export const SYMPTOM_LABEL: Record<SymptomCategory, string> = {
  FEBRIL: 'Febril',
  GASTROINTESTINAL: 'Gastrointestinal',
  RESPIRATORIO: 'Respiratorio',
  ERUPTIVO: 'Eruptivo',
  OTRO: 'Otro',
};

/** Para frases como "cuadros febriles". */
export const SYMPTOM_PLURAL: Record<SymptomCategory, string> = {
  FEBRIL: 'febriles',
  GASTROINTESTINAL: 'gastrointestinales',
  RESPIRATORIO: 'respiratorios',
  ERUPTIVO: 'eruptivos',
  OTRO: 'de otro tipo',
};

export const ALERT_STATUS_LABEL: Record<AlertStatus, string> = {
  ACTIVA: 'Activa',
  EN_SEGUIMIENTO: 'En seguimiento',
  CERRADA: 'Cerrada',
  DESCARTADA: 'Descartada',
};

export const INTENT_LABEL: Record<Intent, string> = {
  ORIENTACION_SINTOMAS: 'Orientación preventiva',
  BUSCAR_CENTRO: 'Centros de salud',
  BUSCAR_INSUMO: 'Insumos y vacunas',
  REPORTAR_SINTOMAS: 'Reporte comunitario',
  EMERGENCIA: 'Emergencia',
  FUERA_DE_ALCANCE: 'Orientador',
};

export const ROLE_LABEL: Record<Role, string> = {
  coordinador_ambulatorio: 'Coordinador de centro',
  epidemiologo: 'Epidemiología',
  admin: 'Administración',
};

export const PROTOCOL_CATEGORY_LABEL: Record<ProtocolCategory, string> = {
  TRIAJE: 'Triaje y emergencias',
  PEDIATRIA: 'Pediatría',
  ENFERMEDADES_VECTORIALES: 'Enfermedades vectoriales',
  GASTROINTESTINAL: 'Gastrointestinal',
  RESPIRATORIO: 'Respiratorio',
  MATERNO_INFANTIL: 'Materno-infantil',
  VACUNACION: 'Vacunación',
  ACCIDENTES_OFIDICOS: 'Accidentes ofídicos',
  CRONICOS: 'Enfermedades crónicas',
};

export const entries = <K extends string>(record: Record<K, string>) =>
  Object.entries(record) as Array<[K, string]>;

/** "1.2 km" o "350 m". */
export function formatDistance(meters?: number): string {
  if (meters === undefined || meters === null) return '';
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

const timeFmt = new Intl.DateTimeFormat('es-VE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' });
const dateTimeFmt = new Intl.DateTimeFormat('es-VE', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Caracas',
});

export const formatTime = (iso?: string | null) => (iso ? timeFmt.format(new Date(iso)) : '');
export const formatDateTime = (iso?: string | null) => (iso ? dateTimeFmt.format(new Date(iso)) : '');

/** "hace 5 min", "hace 3 h"... */
export function timeAgo(iso?: string | null): string {
  if (!iso) return 'sin fecha';
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'hace instantes';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `hace ${hours} h`;
  return `hace ${Math.round(hours / 24)} días`;
}
