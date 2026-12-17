import { Routes } from '@angular/router';
import { staffGuard } from './core/auth.service';

/** Las 5 vistas del Documento Maestro (§7), cargadas bajo demanda. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'orientador' },
  {
    path: 'orientador',
    title: 'Orientador sanitario · Coro Salud Pública IA',
    loadComponent: () => import('./pages/health-guide/health-guide.page').then((m) => m.HealthGuidePage),
  },
  {
    path: 'mapa',
    title: 'Mapa de ambulatorios y guardias · Coro Salud Pública IA',
    loadComponent: () => import('./pages/ambulatory-map/ambulatory-map.page').then((m) => m.AmbulatoryMapPage),
  },
  {
    path: 'insumos',
    title: 'Insumos y vacunas · Coro Salud Pública IA',
    loadComponent: () => import('./pages/supply-availability/supply-availability.page').then((m) => m.SupplyAvailabilityPage),
  },
  {
    path: 'radar',
    title: 'Radar epidemiológico · Coro Salud Pública IA',
    loadComponent: () => import('./pages/epidemic-radar/epidemic-radar.page').then((m) => m.EpidemicRadarPage),
  },
  {
    path: 'gestion/acceso',
    title: 'Acceso del personal · Coro Salud Pública IA',
    loadComponent: () => import('./pages/center-admin/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'gestion',
    title: 'Consola de centros · Coro Salud Pública IA',
    canActivate: [staffGuard],
    loadComponent: () => import('./pages/center-admin/center-admin.page').then((m) => m.CenterAdminPage),
  },
  {
    path: 'verificar',
    title: 'Verificar comprobante · Coro Salud Pública IA',
    loadComponent: () => import('./pages/verify/verify-delivery.page').then((m) => m.VerifyDeliveryPage),
  },
  {
    path: 'verificar/:code',
    title: 'Verificar comprobante · Coro Salud Pública IA',
    loadComponent: () => import('./pages/verify/verify-delivery.page').then((m) => m.VerifyDeliveryPage),
  },
  { path: '**', redirectTo: 'orientador' },
];
