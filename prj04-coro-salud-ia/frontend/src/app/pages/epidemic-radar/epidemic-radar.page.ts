import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { ApiService, humanError } from '../../core/api.service';
import { LocationService } from '../../core/location.service';
import { RealtimeService } from '../../core/realtime.service';
import type { AgeRange, Ambulatory, Campaign, EpidemicAlert, Parish, RadarStats, ReportResponse, SymptomCategory } from '../../core/api.models';
import { ALERT_STATUS_LABEL, CAMPAIGN_TYPE_LABEL, PARISH_LABEL, SYMPTOM_LABEL, entries, formatDateTime, formatTime, timeAgo } from '../../core/labels';
import { CoroMapComponent } from '../../shared/coro-map.component';
import { LocationBarComponent } from '../../shared/location-bar.component';

/** Pantalla 4 — Monitor Epidemiológico Comunitario (EpidemicRadarView). */
@Component({
  selector: 'coro-epidemic-radar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CoroMapComponent, LocationBarComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
      <div>
        <span class="eyebrow">Radar epidemiológico</span>
        <h1 class="h4 fw-bold mb-0">Alertas tempranas por parroquia</h1>
      </div>
      <span class="badge" [class]="realtime.connection() === 'connected' ? 'badge-soft-green' : 'badge-soft-amber'">
        <span class="status-dot" [class.status-dot-off]="realtime.connection() !== 'connected'"></span>
        {{ realtime.connection() === 'connected' ? 'En vivo' : 'Reconectando…' }}
      </span>
    </div>

    <div class="row g-3 mb-3">
      <div class="col-6 col-md-3"><div class="stat-card"><span>Reportes 24 h</span><strong>{{ stats()?.total ?? '—' }}</strong></div></div>
      <div class="col-6 col-md-3"><div class="stat-card"><span>Alertas abiertas</span><strong class="text-coro-red">{{ openAlerts().length }}</strong></div></div>
      <div class="col-12 col-md-6">
        <div class="stat-card">
          <span>Regla del radar</span>
          @if (stats(); as s) {
            <p class="small mb-0 mt-1">≥ {{ s.rule.minReports }} reportes con similitud ≥ {{ s.rule.minSimilarity }} en {{ s.rule.radiusMeters }} m dentro de {{ s.rule.windowHours }} h.</p>
          }
        </div>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-lg-7">
        <section class="card border-0 rounded-4 overflow-hidden mb-3">
          <coro-map
            [centers]="centers()"
            [alerts]="openAlerts()"
            [userLocation]="loc.location()"
            [pickable]="true"
            height="400px"
            ariaLabel="Mapa de alertas epidemiológicas"
            (locationPicked)="loc.set($event, 'mapa')"
          />
        </section>

        <section class="card border-0 rounded-4">
          <div class="card-body p-3">
            <h2 class="h6 fw-bold">Alertas</h2>
            @if (error(); as e) { <div class="alert alert-warning small" role="alert">{{ e }}</div> }
            @for (a of openAlerts(); track a.id) {
              <article class="alert-card mb-2" [class.alert-card-new]="a.id === flashId()">
                <div class="d-flex justify-content-between gap-2 flex-wrap">
                  <strong>{{ symptomLabel[a.symptomCategory] }} · {{ parishLabel[a.parish] }}</strong>
                  <span class="d-flex gap-1">
                    <span class="badge" [class]="a.severity === 'ALTA' ? 'badge-soft-red' : 'badge-soft-amber'">{{ a.severity === 'ALTA' ? 'Alta' : 'Preventiva' }}</span>
                    <span class="badge badge-soft-blue">{{ statusLabel[a.alertState] }}</span>
                  </span>
                </div>
                <div class="small mt-1">
                  {{ a.reportCount }} reportes similares (≈{{ a.affectedEstimate }} personas) en {{ a.radiusMeters }} m · actualizada {{ ago(a.updatedAt) }}
                </div>
                @if (a.topConcepts.length) { <div class="small text-secondary">Síntomas: {{ concepts(a.topConcepts) }}</div> }
                <p class="small mb-1 mt-1">{{ a.recommendation }}</p>
                <p class="disclaimer mb-0 mt-1">{{ a.disclaimer }}</p>
              </article>
            } @empty {
              <div class="empty-state">No hay alertas abiertas. El radar está vigilando los reportes de las últimas 24 horas.</div>
            }
          </div>
        </section>
      </div>

      <div class="col-lg-5">
        <section class="card border-0 rounded-4 mb-3">
          <div class="card-body p-3">
            <h2 class="h6 fw-bold">Reportes por parroquia (24 h)</h2>
            @for (row of parishRows(); track row.key) {
              <div class="bar-row">
                <span class="small">{{ row.label }}</span>
                <div class="bar"><div class="bar-fill" [style.width.%]="row.pct"></div></div>
                <span class="small fw-semibold">{{ row.count }}</span>
              </div>
            }
            <h2 class="h6 fw-bold mt-3">Por tipo de síntomas</h2>
            <div class="d-flex flex-wrap gap-1">
              @for (row of categoryRows(); track row.key) {
                <span class="badge badge-soft-blue">{{ row.label }}: {{ row.count }}</span>
              }
            </div>
          </div>
        </section>

        <section class="card border-0 rounded-4 mb-3">
          <div class="card-body p-3">
            <h2 class="h6 fw-bold">Próximas jornadas preventivas</h2>
            @for (c of campaigns(); track c.id) {
              <div class="border-bottom py-2 small">
                <span class="badge badge-soft-blue me-1">{{ campaignType[c.type] }}</span>
                <strong>{{ c.title }}</strong>
                <div class="text-secondary">{{ when(c.startsAt) }}–{{ time(c.endsAt) }} · {{ c.ambulatory?.name ?? c.place }}</div>
                <div class="text-secondary">{{ parishText(c.parishes) }}@if (c.targetGroup) { · {{ c.targetGroup }} }</div>
              </div>
            } @empty {
              <p class="small text-secondary mb-0">No hay jornadas programadas por ahora.</p>
            }
          </div>
        </section>

        <section class="card border-0 rounded-4">
          <div class="card-body p-3">
            <h2 class="h6 fw-bold mb-1">Reportar síntomas en mi comunidad</h2>
            <p class="small text-secondary">Anónimo: no guardamos tu texto, solo los síntomas y tu sector (redondeado a ~100 m; a los 7 días se archiva sin los detalles).</p>
            <form (ngSubmit)="submit()">
              <label for="r-text" class="form-label small fw-semibold">¿Qué síntomas ves?</label>
              <textarea id="r-text" name="text" class="form-control" rows="3" maxlength="600"
                placeholder="Ej.: varios vecinos con fiebre, dolor de cabeza y dolor detrás de los ojos"
                [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>
              <div class="row g-2 mt-1">
                <div class="col-7">
                  <label for="r-age" class="form-label small fw-semibold">Edad de los afectados</label>
                  <select id="r-age" name="age" class="form-select form-select-sm" [ngModel]="age()" (ngModelChange)="age.set($event)">
                    @for (a of ages; track a[0]) { <option [value]="a[0]">{{ a[1] }}</option> }
                  </select>
                </div>
                <div class="col-5">
                  <label for="r-count" class="form-label small fw-semibold">Personas</label>
                  <input id="r-count" name="count" type="number" min="1" max="20" class="form-control form-control-sm" [ngModel]="count()" (ngModelChange)="count.set(+$event)" />
                </div>
              </div>
              <div class="mt-2"><coro-location-bar /></div>
              <button type="submit" class="btn btn-coro w-100 mt-2" [disabled]="sending() || text().trim().length < 10 || !loc.hasLocation()">
                {{ sending() ? 'Enviando…' : 'Enviar reporte anónimo' }}
              </button>
              @if (!loc.hasLocation()) { <div class="small text-secondary mt-1">Comparte tu ubicación o marca tu sector en el mapa para enviar.</div> }
            </form>
            @if (reportResult(); as r) {
              <div class="response-card mt-3" [class.response-emergency]="r.emergency" role="status">
                <p class="mb-1 pre-line">{{ r.message }}</p>
                @if (r.emergency) { <a class="btn btn-danger btn-sm" href="tel:911">Llamar al 911</a> }
                @if (r.alert) { <p class="small fw-semibold mb-0 mt-1">Tu reporte se sumó a una alerta activa en tu sector.</p> }
              </div>
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class EpidemicRadarPage {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly realtime = inject(RealtimeService);
  protected readonly loc = inject(LocationService);

  protected readonly alerts = signal<EpidemicAlert[]>([]);
  protected readonly stats = signal<RadarStats | null>(null);
  protected readonly centers = signal<Ambulatory[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly flashId = signal<string | null>(null);

  protected readonly text = signal('');
  protected readonly age = signal<AgeRange>('NO_INDICA');
  protected readonly count = signal(1);
  protected readonly sending = signal(false);
  protected readonly reportResult = signal<ReportResponse | null>(null);
  protected readonly campaigns = signal<Campaign[]>([]);
  protected readonly campaignType = CAMPAIGN_TYPE_LABEL;
  protected readonly time = formatTime;

  protected readonly symptomLabel = SYMPTOM_LABEL;
  protected readonly parishLabel = PARISH_LABEL;
  protected readonly statusLabel = ALERT_STATUS_LABEL;
  protected readonly ago = timeAgo;
  protected readonly when = formatDateTime;
  protected readonly ages: Array<[AgeRange, string]> = [
    ['NO_INDICA', 'Prefiero no indicar'],
    ['0-4', '0 a 4 años'],
    ['5-14', '5 a 14 años'],
    ['15-29', '15 a 29 años'],
    ['30-59', '30 a 59 años'],
    ['60+', '60 años o más'],
  ];

  protected readonly openAlerts = computed(() => this.alerts().filter((a) => a.alertState === 'ACTIVA' || a.alertState === 'EN_SEGUIMIENTO'));

  protected readonly parishRows = computed(() => {
    const by = this.stats()?.byParish ?? {};
    const max = Math.max(1, ...Object.values(by).map((v) => v ?? 0));
    return entries(PARISH_LABEL).map(([key, label]) => {
      const count = by[key as Parish] ?? 0;
      return { key, label, count, pct: (count / max) * 100 };
    });
  });

  protected readonly categoryRows = computed(() => {
    const by = this.stats()?.byCategory ?? {};
    return entries(SYMPTOM_LABEL).map(([key, label]) => ({ key, label, count: by[key as SymptomCategory] ?? 0 }));
  });

  constructor() {
    this.refresh();
    this.api
      .ambulatories({ limit: 100, maxDistance: 30000 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (c) => this.centers.set(c) });

    merge(this.realtime.alertCreated$, this.realtime.alertUpdated$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((alert) => {
        this.alerts.update((list) => [alert, ...list.filter((a) => a.id !== alert.id)]);
        this.flashId.set(alert.id);
        setTimeout(() => this.flashId.set(null), 4000);
        this.loadStats();
      });

    this.loadCampaigns();
    this.realtime.campaignUpdated$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.loadCampaigns());
  }

  private loadCampaigns(): void {
    this.api
      .campaigns({ limit: 5 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (c) => this.campaigns.set(c) });
  }

  protected parishText = (list: Parish[]) => list.map((p) => PARISH_LABEL[p]).join(', ');

  protected concepts = (list: string[]) => list.map((c) => c.replace(/_/g, ' ')).join(', ');

  protected submit(): void {
    const location = this.loc.location();
    if (!location || this.text().trim().length < 10) return;
    this.sending.set(true);
    this.reportResult.set(null);
    this.api
      .report({ text: this.text().trim(), location, ageRange: this.age(), affectedCount: this.count(), source: 'WEB' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.sending.set(false);
          this.reportResult.set(r);
          if (r.accepted) this.text.set('');
          this.loadStats();
        },
        error: (err) => {
          this.sending.set(false);
          const e = humanError(err);
          this.reportResult.set({ accepted: false, emergency: false, message: `${e.message} ${e.suggestion ?? e.details?.join(' · ') ?? ''}`, disclaimer: '' });
        },
      });
  }

  private refresh(): void {
    this.api
      .alerts({ limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (a) => this.alerts.set(a), error: (err) => this.error.set(humanError(err).message) });
    this.loadStats();
  }

  private loadStats(): void {
    this.api
      .radarStats()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (s) => this.stats.set(s) });
  }
}
