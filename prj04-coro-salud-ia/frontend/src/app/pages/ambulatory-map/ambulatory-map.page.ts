import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { ApiService, humanError } from '../../core/api.service';
import { LocationService } from '../../core/location.service';
import { RealtimeService } from '../../core/realtime.service';
import type { Ambulatory, AmbulatoryDetail, CenterType, Parish, Specialty } from '../../core/api.models';
import {
  CENTER_TYPE_LABEL,
  PARISH_LABEL,
  SPECIALTY_LABEL,
  STOCK_BADGE,
  STOCK_LABEL,
  entries,
  formatDistance,
  formatTime,
  timeAgo,
} from '../../core/labels';
import { CoroMapComponent } from '../../shared/coro-map.component';
import { LocationBarComponent } from '../../shared/location-bar.component';

const DAY = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Pantalla 2 — Mapa de Red Ambulatoria y Guardias (AmbulatoryMapView). */
@Component({
  selector: 'coro-ambulatory-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CoroMapComponent, LocationBarComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
      <div>
        <span class="eyebrow">Red ambulatoria</span>
        <h1 class="h4 fw-bold mb-0">Centros de salud y guardias en Coro y La Vela</h1>
      </div>
      <coro-location-bar />
    </div>

    <section class="card border-0 rounded-4 mb-3">
      <div class="card-body p-3 row g-2 align-items-end">
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold" for="f-spec">Especialidad / servicio</label>
          <select id="f-spec" class="form-select form-select-sm" [ngModel]="specialty()" (ngModelChange)="specialty.set($event)">
            <option value="">Todas</option>
            @for (s of specialties; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold" for="f-par">Parroquia</label>
          <select id="f-par" class="form-select form-select-sm" [ngModel]="parish()" (ngModelChange)="parish.set($event)">
            <option value="">Todas</option>
            @for (p of parishes; track p[0]) { <option [value]="p[0]">{{ p[1] }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label small fw-semibold" for="f-type">Tipo de centro</label>
          <select id="f-type" class="form-select form-select-sm" [ngModel]="type()" (ngModelChange)="type.set($event)">
            <option value="">Todos</option>
            @for (t of types; track t[0]) { <option [value]="t[0]">{{ t[1] }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-3">
          <div class="form-check form-switch mb-1">
            <input class="form-check-input" type="checkbox" role="switch" id="f-open" [ngModel]="openNow()" (ngModelChange)="openNow.set($event)" />
            <label class="form-check-label small fw-semibold" for="f-open">Solo abiertos ahora</label>
          </div>
        </div>
      </div>
    </section>

    <div class="row g-3">
      <div class="col-lg-7">
        <section class="card border-0 rounded-4 overflow-hidden">
          <coro-map
            [centers]="centers()"
            [userLocation]="loc.location()"
            [selectedId]="selectedId()"
            [pickable]="true"
            height="520px"
            (centerSelected)="select($event)"
            (locationPicked)="loc.set($event, 'mapa')"
          />
          <div class="map-legend small">
            <span><i class="dot" style="background:#2ea043"></i>Abierto</span>
            <span><i class="dot" style="background:#2f81f7"></i>Con emergencia</span>
            <span><i class="dot" style="background:#8b98a9"></i>Cerrado</span>
            <span><i class="dot" style="background:#a371f7"></i>Tu ubicación</span>
          </div>
        </section>
      </div>

      <div class="col-lg-5">
        @if (detail(); as d) {
          <section class="card border-0 rounded-4 mb-3" aria-live="polite">
            <div class="card-body p-4">
              <button type="button" class="btn btn-link btn-sm p-0 mb-2" (click)="clearSelection()">← Volver a la lista</button>
              <div class="d-flex justify-content-between gap-2">
                <div>
                  <h2 class="h5 fw-bold mb-1">{{ d.name }}</h2>
                  <div class="small text-secondary">{{ typeLabel[d.type] }} · {{ parishLabel[d.parish] }}</div>
                </div>
                <span class="badge align-self-start" [class]="d.openNow ? 'badge-soft-green' : 'badge-soft-red'">{{ d.openNow ? 'Abierto' : 'Cerrado' }}</span>
              </div>
              @if (d.address) { <p class="small mt-2 mb-1">{{ d.address }}</p> }
              @if (d.phone) { <p class="small mb-1">Teléfono: {{ d.phone }}</p> }

              <h3 class="h6 fw-bold mt-3">Guardias activas</h3>
              @if (d.activeGuards.length) {
                <ul class="list-unstyled small mb-0">
                  @for (g of d.activeGuards; track g.id) {
                    <li><span class="status-dot me-1"></span>{{ specLabel[g.specialty] }} · hasta las {{ time(g.endsAt) }}</li>
                  }
                </ul>
              } @else {
                <p class="small text-secondary mb-0">Sin guardias activas en este momento.</p>
              }

              <h3 class="h6 fw-bold mt-3">Horario</h3>
              <p class="small mb-0">{{ hoursText(d) }}</p>

              <h3 class="h6 fw-bold mt-3">Insumos</h3>
              @if (d.stock.length) {
                <div class="d-flex flex-wrap gap-1">
                  @for (s of d.stock; track s.supply.id) {
                    <span class="badge" [class]="stockBadge[s.stockState]" [title]="stockLabel[s.stockState]">{{ s.supply.name }}</span>
                  }
                </div>
              } @else {
                <p class="small text-secondary mb-0">El centro no ha reportado inventario.</p>
              }

              <p class="small text-secondary mt-3 mb-0">
                Actualizado {{ ago(d.lastReportedAt) }}.
                @if (d.possiblyOutdated) { <strong class="text-coro-red">Dato con más de 24 h: confirma antes de ir.</strong> }
                @if (d.isDemoData) { <span class="d-block">Datos de demostración: ubicación aproximada.</span> }
              </p>
            </div>
          </section>
        } @else {
          <section class="card border-0 rounded-4">
            <div class="card-body p-3">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <strong class="small">{{ centers().length }} centros {{ loc.hasLocation() ? 'ordenados por cercanía' : '' }}</strong>
                @if (loading()) { <span class="small text-secondary">Cargando…</span> }
              </div>
              @if (error(); as e) {
                <div class="alert alert-warning small mb-2" role="alert">{{ e }}</div>
              }
              @if (!loading() && !error() && centers().length === 0) {
                <div class="empty-state">No hay centros que coincidan con los filtros. Prueba quitando “Solo abiertos ahora”.</div>
              }
              <div class="center-list">
                @for (c of centers(); track c.id) {
                  <button type="button" class="center-row" (click)="select(c.id)">
                    <span class="d-flex justify-content-between gap-2">
                      <strong>{{ c.name }}</strong>
                      <span class="small text-nowrap">{{ distance(c.distanceMeters) }}</span>
                    </span>
                    <span class="small text-secondary d-block">{{ typeLabel[c.type] }} · {{ parishLabel[c.parish] }}</span>
                    <span class="d-flex flex-wrap gap-1 mt-1">
                      <span class="badge" [class]="c.openNow ? 'badge-soft-green' : 'badge-soft-red'">{{ c.openNow ? 'Abierto' : 'Cerrado' }}</span>
                      @for (g of c.activeGuards; track g.id) { <span class="badge badge-soft-blue">{{ specLabel[g.specialty] }}</span> }
                    </span>
                  </button>
                }
              </div>
            </div>
          </section>
        }
      </div>
    </div>
  `,
})
export class AmbulatoryMapPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(RealtimeService);
  protected readonly loc = inject(LocationService);

  /** ?centro=<id> desde el orientador u otras vistas. */
  readonly centro = input<string | undefined>();

  protected readonly specialty = signal<Specialty | ''>('');
  protected readonly parish = signal<Parish | ''>('');
  protected readonly type = signal<CenterType | ''>('');
  protected readonly openNow = signal(false);
  protected readonly centers = signal<Ambulatory[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly detail = signal<AmbulatoryDetail | null>(null);

  protected readonly specialties = entries(SPECIALTY_LABEL);
  protected readonly parishes = entries(PARISH_LABEL);
  protected readonly types = entries(CENTER_TYPE_LABEL);
  protected readonly specLabel = SPECIALTY_LABEL;
  protected readonly typeLabel = CENTER_TYPE_LABEL;
  protected readonly parishLabel = PARISH_LABEL;
  protected readonly stockLabel = STOCK_LABEL;
  protected readonly stockBadge = STOCK_BADGE;
  protected readonly distance = formatDistance;
  protected readonly time = formatTime;
  protected readonly ago = timeAgo;

  private readonly filters = computed(() => ({
    specialty: this.specialty(),
    parish: this.parish(),
    type: this.type(),
    openNow: this.openNow() || undefined,
    ...(this.loc.location() ?? {}),
    maxDistance: 30000,
    limit: 100,
  }));

  constructor() {
    effect(() => {
      const filters = this.filters();
      untracked(() => this.load(filters));
    });
    effect(() => {
      const id = this.centro();
      if (id) untracked(() => this.select(id));
    });
    merge(this.realtime.ambulatoryUpdated$, this.realtime.supplyUpdated$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.load(this.filters());
        const id = this.selectedId();
        if (id) this.loadDetail(id);
      });
  }

  protected select(id: string): void {
    this.selectedId.set(id);
    this.loadDetail(id);
  }

  protected clearSelection(): void {
    this.selectedId.set(null);
    this.detail.set(null);
    this.router.navigate([], { queryParams: {} });
  }

  protected hoursText(a: Ambulatory): string {
    if (!a.openingHours.length) return 'Sin horario registrado.';
    if (a.openingHours.every((h) => h.open === '00:00' && h.close === '23:59') && a.openingHours.length === 7) return '24 horas, todos los días.';
    const byRange = new Map<string, number[]>();
    for (const h of a.openingHours) {
      const key = `${h.open}–${h.close}`;
      byRange.set(key, [...(byRange.get(key) ?? []), h.day]);
    }
    return [...byRange.entries()]
      .map(([range, days]) => `${days.length === 7 ? 'Todos los días' : days.map((d) => DAY[d]).join(', ')} ${range}`)
      .join(' · ');
  }

  private load(filters: ReturnType<AmbulatoryMapPage['filters']>): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .ambulatories(filters)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.centers.set(list);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(humanError(err).message);
          this.loading.set(false);
        },
      });
  }

  private loadDetail(id: string): void {
    this.api
      .ambulatory(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => this.detail.set(d),
        error: (err) => this.error.set(humanError(err).message),
      });
  }
}
