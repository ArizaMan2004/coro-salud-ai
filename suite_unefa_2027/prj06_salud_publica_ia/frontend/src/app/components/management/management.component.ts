import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, CatalogSummary, RadarStats } from '../../../api.service';

@Component({
  selector: 'app-management',
  standalone: true,
  template: `
    <section class="card border-0 shadow-sm rounded-4 mb-4">
      <div class="card-body p-4 p-lg-5">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <span class="eyebrow">OPERACIONES</span>
            <h1 class="h3 fw-bold mb-2">Gestión y estado del sistema</h1>
            <p class="text-secondary mb-0">Panel de solo lectura con el estado del catálogo, la red de guardias y el radar comunitario.</p>
          </div>
          <span class="badge badge-soft-amber align-self-start">Solo lectura</span>
        </div>
        <div class="alert alert-warning mt-4 mb-0 small" role="note">
          <strong>Escrituras administrativas deshabilitadas.</strong> No se exponen altas, bajas o cambios de inventario sin autenticación, autorización por rol y auditoría. Los datos sembrados son referencias institucionales; confirma la información con la autoridad sanitaria local.
        </div>
      </div>
    </section>

    @if (error()) {
      <div class="alert alert-warning" role="status">No se pudo cargar el resumen operativo.</div>
    }

    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3">
        <div class="stat-card"><span>Centros</span><strong>{{ summary()?.facilities ?? '—' }}</strong></div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="stat-card"><span>Guardias activas</span><strong>{{ summary()?.activeOnCall ?? '—' }}</strong></div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="stat-card"><span>Insumos / vacunas</span><strong>{{ summary()?.supplies ?? '—' }}</strong></div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="stat-card"><span>Protocolos RAG</span><strong>{{ summary()?.protocols ?? '—' }}</strong></div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-lg-6">
        <section class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-body p-4">
            <span class="eyebrow">RED ASISTENCIAL</span>
            <h2 class="h5 fw-bold">Centros por parroquia</h2>
            <table class="table table-sm align-middle mb-0">
              <thead><tr><th>Parroquia</th><th class="text-end">Centros</th></tr></thead>
              <tbody>
                @for (item of summary()?.byParish ?? []; track item.parish) {
                  <tr><td>{{ item.parish }}</td><td class="text-end fw-semibold">{{ item.count }}</td></tr>
                }
              </tbody>
            </table>
            @if (!(summary()?.byParish?.length)) { <p class="small text-secondary mb-0">Sin datos.</p> }
          </div>
        </section>
      </div>

      <div class="col-lg-6">
        <section class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-body p-4">
            <span class="eyebrow">NIVELES DE ATENCIÓN</span>
            <h2 class="h5 fw-bold">Centros por tipo</h2>
            <table class="table table-sm align-middle mb-0">
              <thead><tr><th>Tipo</th><th class="text-end">Centros</th></tr></thead>
              <tbody>
                @for (item of summary()?.byType ?? []; track item.type) {
                  <tr><td>{{ typeLabel(item.type) }}</td><td class="text-end fw-semibold">{{ item.count }}</td></tr>
                }
              </tbody>
            </table>
            @if (!(summary()?.byType?.length)) { <p class="small text-secondary mb-0">Sin datos.</p> }
          </div>
        </section>
      </div>

      <div class="col-lg-6">
        <section class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-body p-4">
            <span class="eyebrow">RADAR 24 H</span>
            <h2 class="h5 fw-bold">Reportes comunitarios</h2>
            <div class="d-flex justify-content-between border-bottom py-2"><span>Total en ventana</span><strong>{{ stats()?.totalReports ?? 0 }}</strong></div>
            <div class="d-flex justify-content-between border-bottom py-2"><span>Umbral de alerta</span><strong>{{ stats()?.radarRule?.minimumReports ?? 5 }} reportes</strong></div>
            <div class="d-flex justify-content-between border-bottom py-2"><span>Similitud mínima</span><strong>{{ stats()?.radarRule?.similarityThreshold ?? 0.82 }}</strong></div>
            <div class="d-flex justify-content-between py-2"><span>Radio / ventana</span><strong>{{ stats()?.radarRule?.radiusMeters ?? 500 }} m / {{ stats()?.radarRule?.windowHours ?? 24 }} h</strong></div>
            @for (item of stats()?.byCategory ?? []; track item.category) {
              <div class="d-flex justify-content-between small text-secondary"><span>{{ categoryLabel(item.category) }}</span><span>{{ item.count }}</span></div>
            }
          </div>
        </section>
      </div>

      <div class="col-lg-6">
        <section class="card border-0 shadow-sm rounded-4 h-100">
          <div class="card-body p-4">
            <span class="eyebrow">SEGURIDAD CLÍNICA</span>
            <h2 class="h5 fw-bold">Reglas obligatorias activas</h2>
            <ul class="list-unstyled small mb-0">
              <li class="d-flex gap-2 mb-2"><span class="text-coro-red">●</span><span>Prohibición de recetas, dosis y diagnósticos definitivos.</span></li>
              <li class="d-flex gap-2 mb-2"><span class="text-coro-red">●</span><span>Derivación prioritaria al Hospital Universitario Dr. Alfredo Van Grieken y líneas 911 / 171.</span></li>
              <li class="d-flex gap-2 mb-2"><span class="text-coro-teal">●</span><span>Descargo ético obligatorio en toda orientación preventiva.</span></li>
              <li class="d-flex gap-2 mb-2"><span class="text-coro-teal">●</span><span>Radar: 5 reportes, similitud ≥ 0,82, radio ≤ 500 m y ventana ≤ 24 h.</span></li>
              <li class="d-flex gap-2"><span class="text-coro-blue">●</span><span>Texto comunitario no almacenado; vector y ubicación con expiración de 7 días.</span></li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class ManagementComponent {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly summary = signal<CatalogSummary | null>(null);
  readonly stats = signal<RadarStats | null>(null);
  readonly error = signal(false);

  constructor() {
    this.api.summary().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: summary => this.summary.set(summary),
      error: () => this.error.set(true),
    });
    this.api.stats().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: stats => this.stats.set(stats),
      error: () => this.error.set(true),
    });
  }

  typeLabel(type: string): string {
    return ({ I: 'Ambulatorio Tipo I', II: 'Ambulatorio Tipo II', III: 'CDI Tipo III', hospital: 'Hospital' } as Record<string, string>)[type] ?? type;
  }

  categoryLabel(category: string): string {
    return ({ respiratorio: 'Respiratorio', gastrointestinal: 'Gastrointestinal', febril: 'Febril', vectorial: 'Vectorial', otro: 'Otro' } as Record<string, string>)[category] ?? category;
  }
}
