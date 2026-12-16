import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, ConnectionState, PublicAlert, RadarStats } from '../../../api.service';

@Component({
  selector: 'app-radar',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <section class="card border-0 shadow-sm rounded-4 mb-4">
      <div class="card-body p-4 p-lg-5">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <span class="eyebrow">VIGILANCIA COMUNITARIA</span>
            <h1 class="h3 fw-bold mb-2">Radar epidemiológico en vivo</h1>
            <p class="text-secondary mb-0">Señales agregadas para orientar la prevención. No identifican enfermedades ni sustituyen la evaluación clínica individual.</p>
          </div>
          <span class="badge" [class]="connection() === 'connected' ? 'badge-soft-green' : 'badge-soft-amber'">
            <span class="status-dot"></span> {{ connectionLabel() }}
          </span>
        </div>

        <div class="alert alert-info mt-4 mb-0 small" role="note">
          <strong>Regla del radar:</strong> se activa una alerta cuando hay al menos 5 reportes comunitarios con similitud semántica ≥ 0,82, dentro de un radio ≤ 500 m y en una ventana ≤ 24 h. El texto original no se almacena.
        </div>
      </div>
    </section>

    <div class="row g-4">
      <div class="col-lg-5">
        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-4">
            <span class="eyebrow">ENVIAR SEÑAL</span>
            <h2 class="h5 fw-bold">Reporte comunitario</h2>
            <p class="small text-secondary">No incluyas nombres, teléfonos, direcciones ni datos personales. La ubicación precisa se conserva hasta 7 días para agrupar señales.</p>

            <label class="form-label small fw-semibold" for="report-parish">Parroquia</label>
            <select id="report-parish" class="form-select mb-3" [ngModel]="parish()" (ngModelChange)="parish.set($event)">
              @for (item of parishes; track item) { <option [value]="item">{{ item }}</option> }
            </select>

            <label class="form-label small fw-semibold" for="report-category">Categoría de síntomas</label>
            <select id="report-category" class="form-select mb-3" [ngModel]="category()" (ngModelChange)="category.set($event)">
              @for (item of categories; track item.value) { <option [value]="item.value">{{ item.label }}</option> }
            </select>

            <label class="form-label small fw-semibold" for="report-text">Descripción breve</label>
            <textarea id="report-text" class="form-control mb-2" rows="3" maxlength="600" placeholder="Ej.: fiebre y dolor de cabeza en varias personas del sector" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>
            <div class="small text-secondary mb-3">{{ text().length }} / 600</div>

            <div class="d-flex flex-wrap gap-2 mb-2">
              <button type="button" class="btn btn-sm btn-outline-coro" (click)="locate()" [disabled]="locating()">{{ locating() ? 'Ubicando…' : 'Usar mi ubicación' }}</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" (click)="useReference('coro')">Referencia Coro</button>
              <button type="button" class="btn btn-sm btn-outline-secondary" (click)="useReference('vela')">Referencia La Vela</button>
            </div>
            <p class="small text-secondary mb-3">
              @if (coords(); as point) {
                Coordenadas: {{ point[1].toFixed(5) }}, {{ point[0].toFixed(5) }}
              } @else {
                Selecciona una ubicación para enviar la señal.
              }
            </p>

            <button type="button" class="btn btn-coro w-100" (click)="submit()" [disabled]="!text().trim() || !coords() || submitting()">
              {{ submitting() ? 'Enviando…' : 'Compartir señal comunitaria' }}
            </button>

            @if (message()) {
              <div class="alert mt-3 mb-0 small" [class.alert-danger]="error()" [class.alert-success]="!error()" role="status">{{ message() }}</div>
            }
          </div>
        </section>
      </div>

      <div class="col-lg-7">
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-3">
            <div class="stat-card"><span>Reportes 24 h</span><strong>{{ stats()?.totalReports ?? 0 }}</strong></div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card"><span>Parroquias</span><strong>{{ stats()?.byParish?.length ?? 0 }}</strong></div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card"><span>Umbral</span><strong>5</strong></div>
          </div>
          <div class="col-6 col-md-3">
            <div class="stat-card"><span>Similitud</span><strong>0,82</strong></div>
          </div>
        </div>

        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <span class="eyebrow">ALERTAS AGREGADAS</span>
                <h2 class="h5 fw-bold mb-0">Señales recientes</h2>
              </div>
              <button type="button" class="btn btn-sm btn-outline-secondary" (click)="loadStats()">Actualizar</button>
            </div>

            @for (alert of alerts(); track alert.id) {
              <article class="alert-card mb-3">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <strong>{{ alert.symptomCategory }} · {{ alert.parish }}</strong>
                  <span class="badge badge-soft-red">{{ alert.count }} reportes</span>
                </div>
                <p class="small mb-1">Radio {{ alert.radiusMeters }} m · ventana {{ alert.windowHours }} h · similitud ≥ {{ alert.similarityThreshold }}</p>
                <p class="small mb-1">{{ alert.recommendation }}</p>
                <p class="small text-secondary mb-0">{{ alert.issuedAt | date: 'dd/MM/yyyy HH:mm' }} · Señal agregada, no diagnóstico clínico.</p>
              </article>
            }

            @if (!alerts().length) {
              <p class="empty-state mb-0">Sin alertas nuevas recibidas en esta sesión. Las alertas requieren al menos cinco reportes similares en 24 horas y dentro de 500 m.</p>
            }
          </div>
        </section>

        <section class="card border-0 shadow-sm rounded-4 mt-4">
          <div class="card-body p-4">
            <span class="eyebrow">DISTRIBUCIÓN 24 H</span>
            <div class="row g-3">
              <div class="col-md-6">
                <h3 class="h6 fw-bold">Por parroquia</h3>
                @for (item of stats()?.byParish ?? []; track item.parish) {
                  <div class="d-flex justify-content-between small border-bottom py-1"><span>{{ item.parish }}</span><strong>{{ item.count }}</strong></div>
                }
                @if (!(stats()?.byParish?.length)) { <p class="small text-secondary mb-0">Sin reportes.</p> }
              </div>
              <div class="col-md-6">
                <h3 class="h6 fw-bold">Por categoría</h3>
                @for (item of stats()?.byCategory ?? []; track item.category) {
                  <div class="d-flex justify-content-between small border-bottom py-1"><span>{{ categoryLabel(item.category) }}</span><strong>{{ item.count }}</strong></div>
                }
                @if (!(stats()?.byCategory?.length)) { <p class="small text-secondary mb-0">Sin reportes.</p> }
              </div>
            </div>
            <p class="small text-secondary mt-3 mb-0">{{ stats()?.privacy }}</p>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class RadarComponent {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly alerts = signal<PublicAlert[]>([]);
  readonly stats = signal<RadarStats | null>(null);
  readonly connection = signal<ConnectionState>('connecting');
  readonly parish = signal('San Antonio');
  readonly category = signal('febril');
  readonly text = signal('');
  readonly coords = signal<[number, number] | null>(null);
  readonly locating = signal(false);
  readonly submitting = signal(false);
  readonly message = signal('');
  readonly error = signal(false);
  readonly parishes = ['Santa Ana', 'San Antonio', 'San Gabriel', 'Guzmán Guillermo', 'Municipio Colina'];
  readonly categories = [
    { value: 'respiratorio', label: 'Respiratorio' },
    { value: 'gastrointestinal', label: 'Gastrointestinal' },
    { value: 'febril', label: 'Febril' },
    { value: 'vectorial', label: 'Vectorial' },
    { value: 'otro', label: 'Otro' },
  ];

  constructor() {
    this.api.alerts$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(alerts => {
      this.alerts.set(alerts);
      this.loadStats();
    });
    this.api.connection$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(state => this.connection.set(state));
    this.loadStats();
  }

  loadStats() {
    this.api.stats().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: stats => this.stats.set(stats),
      error: () => this.stats.set(null),
    });
  }

  locate() {
    if (!navigator.geolocation) {
      this.error.set(true);
      this.message.set('Este dispositivo no ofrece geolocalización. Usa un punto de referencia.');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      position => {
        this.coords.set([position.coords.longitude, position.coords.latitude]);
        this.locating.set(false);
        this.error.set(false);
        this.message.set('Ubicación lista. Puedes enviar la señal.');
      },
      () => {
        this.locating.set(false);
        this.error.set(true);
        this.message.set('No se obtuvo permiso de ubicación. Puedes usar un punto de referencia.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  useReference(reference: 'coro' | 'vela') {
    this.coords.set(reference === 'coro' ? [-69.6734, 11.4045] : [-69.5668, 11.4621]);
    this.error.set(false);
    this.message.set(reference === 'coro' ? 'Punto de referencia: centro de Coro.' : 'Punto de referencia: La Vela de Coro.');
  }

  submit() {
    const point = this.coords();
    const text = this.text().trim();
    if (!point || !text) return;
    this.submitting.set(true);
    this.error.set(false);
    this.message.set('');
    this.api.report({ symptomCategory: this.category(), text, coordinates: point, parish: this.parish() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {
          this.submitting.set(false);
          if (result.emergency) {
            this.error.set(true);
            this.message.set(`${result.response ?? ''} ${result.disclaimer ?? ''}`.trim());
            return;
          }
          if (result.alert) {
            this.message.set(`Señal recibida. Se activó una alerta agregada para revisión sanitaria (${result.alert.count} reportes similares).`);
          } else {
            this.message.set(`Señal recibida (${result.clusterCount ?? 0}/${result.minimumReports ?? 5} reportes similares). No se almacenó el texto original.`);
          }
          this.text.set('');
          this.loadStats();
        },
        error: () => {
          this.submitting.set(false);
          this.error.set(true);
          this.message.set('No se pudo enviar la señal. Inténtalo más tarde.');
        },
      });
  }

  connectionLabel(): string {
    return ({ connecting: 'Conectando…', connected: 'Radar conectado', disconnected: 'Radar desconectado' } as Record<ConnectionState, string>)[this.connection()];
  }

  categoryLabel(category: string): string {
    return ({ respiratorio: 'Respiratorio', gastrointestinal: 'Gastrointestinal', febril: 'Febril', vectorial: 'Vectorial', otro: 'Otro' } as Record<string, string>)[category] ?? category;
  }
}
