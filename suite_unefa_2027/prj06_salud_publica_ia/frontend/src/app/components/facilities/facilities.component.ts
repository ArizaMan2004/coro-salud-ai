import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, Facility, Supply } from '../../../api.service';

@Component({
  selector: 'app-facilities',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="card border-0 shadow-sm rounded-4 mb-4">
      <div class="card-body p-4 p-lg-5">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <span class="eyebrow">ATENCIÓN CERCA DE TI</span>
            <h1 class="h3 fw-bold mb-2">Red ambulatoria y guardias</h1>
            <p class="text-secondary mb-0">Consulta centros de las parroquias de Coro y del eje Coro-La Vela. Confirma siempre horarios y guardias por teléfono antes de trasladarte.</p>
          </div>
          <span class="badge badge-soft-green align-self-start">{{ facilities().length }} centros</span>
        </div>

        <div class="row g-2 align-items-end mt-4">
          <div class="col-md-3">
            <label class="form-label small fw-semibold" for="parish">Parroquia</label>
            <select id="parish" class="form-select" [ngModel]="parish()" (ngModelChange)="parish.set($event)">
              <option value="">Todas las parroquias</option>
              @for (item of parishes; track item) { <option [value]="item">{{ item }}</option> }
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small fw-semibold" for="type">Tipo de centro</label>
            <select id="type" class="form-select" [ngModel]="type()" (ngModelChange)="type.set($event)">
              <option value="">Todos los tipos</option>
              @for (item of types; track item.value) { <option [value]="item.value">{{ item.label }}</option> }
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="facility-search">Buscar</label>
            <input id="facility-search" class="form-control" placeholder="Nombre del centro" [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </div>
          <div class="col-md-2 d-grid">
            <button type="button" class="btn btn-coro" (click)="load()" [disabled]="loading()">{{ loading() ? 'Buscando…' : 'Buscar' }}</button>
          </div>
        </div>
        <div class="form-check mt-3">
          <input class="form-check-input" type="checkbox" id="on-call" [ngModel]="onlyOnCall()" (ngModelChange)="onlyOnCall.set($event)" />
          <label class="form-check-label small" for="on-call">Mostrar solo centros con guardia activa</label>
        </div>
      </div>
    </section>

    @if (error()) {
      <div class="alert alert-warning" role="status">No se pudo cargar el directorio. Confirma horarios y guardias por teléfono con el centro.</div>
    }

    <div class="row g-4">
      @for (facility of facilities(); track facility._id) {
        <div class="col-md-6">
          <article class="card border-0 shadow-sm rounded-4 h-100 facility-card">
            <div class="card-body p-4 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <span class="badge badge-soft-blue mb-2">{{ typeLabel(facility.type) }}</span>
                  @if (facility.emergencyCenter) { <span class="badge badge-soft-red mb-2">Emergencia</span> }
                  <h2 class="h5 fw-bold mb-1">{{ facility.name }}</h2>
                  <p class="small text-secondary mb-2">{{ facility.parish }} · {{ facility.address }}</p>
                </div>
                @if (facility.onCall.active) {
                  <span class="badge badge-soft-green"><span class="status-dot"></span> Guardia activa</span>
                } @else {
                  <span class="badge badge-soft-amber">Guardia por confirmar</span>
                }
              </div>

              <div class="small mb-2"><strong>Guardia:</strong> {{ facility.onCall.schedule || 'Por confirmar' }}</div>
              <div class="small mb-2"><strong>Especialidades:</strong> {{ facility.onCall.specialties.join(', ') || 'Por confirmar' }}</div>
              <div class="small mb-2"><strong>Horario:</strong> {{ facility.openingHours.join(' · ') || 'Por confirmar' }}</div>
              <div class="small mb-3"><strong>Servicios:</strong> {{ facility.services.join(', ') || 'Por confirmar' }}</div>

              <div class="d-flex flex-wrap gap-2 mt-auto">
                <a class="btn btn-sm btn-outline-coro" [href]="mapUrl(facility)" target="_blank" rel="noreferrer">Ver mapa</a>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="openDetail(facility)">Ver insumos</button>
                @if (facility.phone) { <span class="btn btn-sm btn-light disabled">Tel. {{ facility.phone }}</span> }
              </div>
              @if (facility.locationPrecision === 'approximate') {
                <p class="small text-secondary mt-3 mb-0">Ubicación aproximada de referencia. No es una coordenada verificada del establecimiento.</p>
              }
            </div>
          </article>
        </div>
      }
    </div>

    @if (!facilities().length && !loading() && !error()) {
      <p class="empty-state">No hay centros que coincidan con los filtros.</p>
    }

    @if (selected(); as detail) {
      <section class="card border-0 shadow-sm rounded-4 mt-4">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <div>
              <span class="eyebrow">DETALLE DEL CENTRO</span>
              <h2 class="h5 fw-bold mb-1">{{ detail.facility.name }}</h2>
              <p class="small text-secondary mb-0">{{ detail.facility.address }}</p>
            </div>
            <button type="button" class="btn-close" aria-label="Cerrar" (click)="selected.set(null)"></button>
          </div>
          @if (detailLoading()) {
            <p class="small text-secondary mt-3 mb-0">Cargando insumos…</p>
          } @else if (detail.supplies.length) {
            <div class="table-responsive mt-3">
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Insumo</th><th>Categoría</th><th>Cantidad</th><th>Lote</th><th>Estado</th></tr></thead>
                <tbody>
                  @for (supply of detail.supplies; track supply._id) {
                    <tr>
                      <td>{{ supply.name }}</td>
                      <td>{{ categoryLabel(supply.category) }}</td>
                      <td>{{ supply.quantity }} {{ supply.unit }}</td>
                      <td>{{ supply.lot || '—' }}</td>
                      <td><span class="badge" [class]="statusClass(supply.status)">{{ statusLabel(supply.status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="small text-secondary mt-3 mb-0">No hay insumos registrados para este centro.</p>
          }
        </div>
      </section>
    }
  `,
})
export class FacilitiesComponent {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly facilities = signal<Facility[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly parish = signal('');
  readonly type = signal('');
  readonly query = signal('');
  readonly onlyOnCall = signal(false);
  readonly selected = signal<{ facility: Facility; supplies: Supply[] } | null>(null);
  readonly detailLoading = signal(false);
  readonly parishes = ['Santa Ana', 'San Antonio', 'San Gabriel', 'Guzmán Guillermo', 'Municipio Colina'];
  readonly types = [
    { value: 'I', label: 'Ambulatorio Tipo I' },
    { value: 'II', label: 'Ambulatorio Tipo II' },
    { value: 'III', label: 'Centro de Diagnóstico Integral' },
    { value: 'hospital', label: 'Hospital' },
  ];

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api.facilities({
      parish: this.parish() || undefined,
      type: this.type() || undefined,
      onCall: this.onlyOnCall() ? true : undefined,
      q: this.query().trim() || undefined,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: items => {
        this.facilities.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  openDetail(facility: Facility) {
    this.detailLoading.set(true);
    this.selected.set({ facility, supplies: [] });
    this.api.facility(facility._id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: detail => {
        this.selected.set(detail);
        this.detailLoading.set(false);
      },
      error: () => this.detailLoading.set(false),
    });
  }

  mapUrl(facility: Facility): string {
    const [longitude, latitude] = facility.location.coordinates;
    return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
  }

  typeLabel(type: string): string {
    return ({ I: 'Ambulatorio Tipo I', II: 'Ambulatorio Tipo II', III: 'CDI Tipo III', hospital: 'Hospital' } as Record<string, string>)[type] ?? type;
  }

  categoryLabel(category: string): string {
    return ({ vacuna: 'Vacuna', suero: 'Suero', nebulizacion: 'Nebulización', toxoide: 'Toxoide', medicamento_basico: 'Insumo básico' } as Record<string, string>)[category] ?? category;
  }

  statusLabel(status: string): string {
    return ({ available: 'Disponible', limited: 'Limitado', unavailable: 'No disponible', unknown: 'Sin confirmar' } as Record<string, string>)[status] ?? 'Sin confirmar';
  }

  statusClass(status: string): string {
    return ({ available: 'badge-soft-green', limited: 'badge-soft-amber', unavailable: 'badge-soft-red', unknown: 'badge-soft-blue' } as Record<string, string>)[status] ?? 'badge-soft-blue';
  }
}
