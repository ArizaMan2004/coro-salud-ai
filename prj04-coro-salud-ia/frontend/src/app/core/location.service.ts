import { Injectable, computed, signal } from '@angular/core';
import type { LatLng } from './api.models';

/** Centro aproximado de Coro (Plaza Bolívar) para cuando la persona no comparte ubicación. */
export const CORO_CENTER: LatLng = { lat: 11.4045, lng: -69.6734 };

const AREA = { minLat: 11.35, maxLat: 11.5, minLng: -69.75, maxLng: -69.52 };
export const insideServiceArea = (p: LatLng) =>
  p.lat >= AREA.minLat && p.lat <= AREA.maxLat && p.lng >= AREA.minLng && p.lng <= AREA.maxLng;

export type LocationSource = 'gps' | 'mapa' | null;

/**
 * Ubicación de la persona, compartida entre vistas. Nunca se envía sin que la
 * persona la active, y no se guarda en el navegador.
 */
@Injectable({ providedIn: 'root' })
export class LocationService {
  readonly location = signal<LatLng | null>(null);
  readonly source = signal<LocationSource>(null);
  readonly locating = signal(false);
  readonly error = signal<string | null>(null);
  readonly hasLocation = computed(() => this.location() !== null);

  /** Pide la ubicación al navegador. Resuelve true si se obtuvo una ubicación válida. */
  locate(): Promise<boolean> {
    if (!('geolocation' in navigator)) {
      this.error.set('Tu navegador no permite compartir ubicación. Toca el mapa para marcar tu sector.');
      return Promise.resolve(false);
    }
    this.locating.set(true);
    this.error.set(null);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.locating.set(false);
          const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          if (!insideServiceArea(point)) {
            this.error.set('Tu ubicación está fuera de Coro – La Vela. Marca tu sector tocando el mapa.');
            resolve(false);
            return;
          }
          this.set(point, 'gps');
          resolve(true);
        },
        () => {
          this.locating.set(false);
          this.error.set('No pudimos obtener tu ubicación. Revisa el permiso del navegador o marca tu sector en el mapa.');
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    });
  }

  set(point: LatLng, source: LocationSource): void {
    if (!insideServiceArea(point)) {
      this.error.set('Ese punto está fuera del área de servicio (Coro – La Vela).');
      return;
    }
    this.error.set(null);
    this.location.set(point);
    this.source.set(source);
  }

  clear(): void {
    this.location.set(null);
    this.source.set(null);
  }
}
