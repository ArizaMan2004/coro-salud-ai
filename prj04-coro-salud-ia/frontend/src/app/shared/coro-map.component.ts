import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import type { Ambulatory, EpidemicAlert, LatLng } from '../core/api.models';
import { CORO_CENTER } from '../core/location.service';
import { CENTER_TYPE_LABEL, SYMPTOM_LABEL } from '../core/labels';

/** Colores de marcadores legibles sobre el mapa claro y el atenuado del modo oscuro. */
const COLORS = {
  open: '#2ea043',
  closed: '#8b98a9',
  emergency: '#2f81f7',
  alert: '#f85149',
  user: '#a371f7',
};

/**
 * Mapa Leaflet (OpenStreetMap) de la red ambulatoria. Marcadores circulares
 * (sin imágenes externas) coloreados por estado; alertas como círculos rojos.
 */
@Component({
  selector: 'coro-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #host class="coro-map" [style.height]="height()" role="application" [attr.aria-label]="ariaLabel()"></div>`,
})
export class CoroMapComponent {
  readonly centers = input<Ambulatory[]>([]);
  readonly alerts = input<EpidemicAlert[]>([]);
  readonly userLocation = input<LatLng | null>(null);
  readonly selectedId = input<string | null>(null);
  readonly height = input('420px');
  readonly ariaLabel = input('Mapa de centros de salud de Coro y La Vela');
  /** Si es true, un clic en el mapa emite la ubicación elegida. */
  readonly pickable = input(false);

  readonly centerSelected = output<string>();
  readonly locationPicked = output<LatLng>();

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host');
  private map?: L.Map;
  private readonly centerLayer = L.layerGroup();
  private readonly alertLayer = L.layerGroup();
  private readonly userLayer = L.layerGroup();
  private readonly markers = new Map<string, L.CircleMarker>();

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.map = L.map(this.host().nativeElement, { zoomControl: true, scrollWheelZoom: false }).setView(
        [CORO_CENTER.lat, CORO_CENTER.lng],
        13,
      );
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; colaboradores de OpenStreetMap',
      }).addTo(this.map);
      this.centerLayer.addTo(this.map);
      this.alertLayer.addTo(this.map);
      this.userLayer.addTo(this.map);
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        if (this.pickable()) this.locationPicked.emit({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      this.drawCenters();
      this.drawAlerts();
      this.drawUser();
      // El contenedor puede cambiar de tamaño al montarse en una pestaña.
      setTimeout(() => this.map?.invalidateSize(), 200);
    });

    effect(() => {
      this.centers();
      this.drawCenters();
    });
    effect(() => {
      this.alerts();
      this.drawAlerts();
    });
    effect(() => {
      this.userLocation();
      this.drawUser();
    });
    effect(() => {
      const id = this.selectedId();
      const marker = id ? this.markers.get(id) : undefined;
      if (marker && this.map) {
        this.map.setView(marker.getLatLng(), Math.max(this.map.getZoom(), 15));
        marker.openPopup();
      }
    });

    destroyRef.onDestroy(() => this.map?.remove());
  }

  private drawCenters(): void {
    if (!this.map) return;
    this.centerLayer.clearLayers();
    this.markers.clear();
    for (const c of this.centers()) {
      const isEmergency = c.type === 'HOSPITAL' || c.activeGuards.some((g) => g.specialty === 'EMERGENCIA');
      const color = !c.openNow ? COLORS.closed : isEmergency ? COLORS.emergency : COLORS.open;
      const marker = L.circleMarker([c.location.lat, c.location.lng], {
        radius: c.type === 'HOSPITAL' ? 11 : 8,
        color: '#fff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      })
        .bindTooltip(c.name)
        .bindPopup(this.popup(c))
        .on('click', () => this.centerSelected.emit(c.id));
      marker.addTo(this.centerLayer);
      this.markers.set(c.id, marker);
    }
  }

  private drawAlerts(): void {
    if (!this.map) return;
    this.alertLayer.clearLayers();
    for (const a of this.alerts()) {
      L.circle([a.centroid.lat, a.centroid.lng], {
        radius: a.radiusMeters,
        color: COLORS.alert,
        weight: 2,
        fillColor: COLORS.alert,
        fillOpacity: a.alertState === 'ACTIVA' ? 0.18 : 0.08,
        dashArray: a.alertState === 'ACTIVA' ? undefined : '6 6',
      })
        .bindTooltip(`Alerta ${SYMPTOM_LABEL[a.symptomCategory].toLowerCase()} · ${a.reportCount} reportes`)
        .addTo(this.alertLayer);
    }
  }

  private drawUser(): void {
    if (!this.map) return;
    this.userLayer.clearLayers();
    const p = this.userLocation();
    if (!p) return;
    L.circleMarker([p.lat, p.lng], { radius: 7, color: '#fff', weight: 3, fillColor: COLORS.user, fillOpacity: 1 })
      .bindTooltip('Tu ubicación')
      .addTo(this.userLayer);
  }

  private popup(c: Ambulatory): string {
    const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
    const state = c.openNow ? '<span class="popup-open">Abierto ahora</span>' : '<span class="popup-closed">Cerrado</span>';
    return `<strong>${esc(c.name)}</strong><br><small>${CENTER_TYPE_LABEL[c.type]}</small><br>${state}`;
  }
}
