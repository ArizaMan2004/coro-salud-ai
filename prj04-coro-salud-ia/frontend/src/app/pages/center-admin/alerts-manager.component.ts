import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { ApiService, humanError } from '../../core/api.service';
import { RealtimeService } from '../../core/realtime.service';
import { ToastService } from '../../core/toast.service';
import type { AlertState, EpidemicAlert } from '../../core/api.models';
import { ALERT_STATUS_LABEL, PARISH_LABEL, SYMPTOM_LABEL, entries, formatDateTime } from '../../core/labels';

/** Gestión de alertas epidemiológicas (epidemiología / administración). */
@Component({
  selector: 'coro-alerts-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h2 class="h5 fw-bold mb-0">Alertas del radar</h2>
      <select class="form-select form-select-sm w-auto" aria-label="Filtrar por estado" [ngModel]="filter()" (ngModelChange)="filter.set($event); load()">
        <option value="">Todos los estados</option>
        @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
      </select>
    </div>
    @if (error(); as e) { <div class="alert alert-warning small" role="alert">{{ e }}</div> }
    @for (a of alerts(); track a.id) {
      <article class="card border-0 rounded-4 mb-2">
        <div class="card-body p-3">
          <div class="d-flex flex-wrap justify-content-between gap-2">
            <strong>{{ symptomLabel[a.symptomCategory] }} · {{ parishLabel[a.parish] }}</strong>
            <span class="d-flex gap-1">
              <span class="badge" [class]="a.severity === 'ALTA' ? 'badge-soft-red' : 'badge-soft-amber'">{{ a.severity === 'ALTA' ? 'Alta' : 'Preventiva' }}</span>
              <span class="badge badge-soft-blue">{{ statusLabel[a.alertState] }}</span>
            </span>
          </div>
          <div class="small text-secondary">
            {{ a.reportCount }} reportes · similitud media {{ a.avgSimilarity }} · desde {{ when(a.windowStart) }} · {{ a.reportIds?.length ?? 0 }} IDs de reporte
          </div>
          @if (a.history?.length) {
            <details class="small mt-1">
              <summary>Historial ({{ a.history!.length }})</summary>
              <ul class="mb-0">
                @for (h of a.history; track $index) { <li>{{ when(h.at) }} · {{ statusLabel[h.alertState] }}@if (h.note) { — {{ h.note }} }</li> }
              </ul>
            </details>
          }
          <div class="row g-2 mt-1 align-items-end">
            <div class="col-sm-4">
              <label class="form-label small mb-0" [attr.for]="'st-' + a.id">Nuevo estado</label>
              <select class="form-select form-select-sm" [id]="'st-' + a.id" [ngModel]="draftStatus()[a.id] ?? a.alertState" (ngModelChange)="setDraft(a.id, $event)">
                @for (s of statuses; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
              </select>
            </div>
            <div class="col-sm-6">
              <label class="form-label small mb-0" [attr.for]="'nt-' + a.id">Nota (opcional)</label>
              <input class="form-control form-control-sm" maxlength="500" [id]="'nt-' + a.id" [ngModel]="notes()[a.id] ?? ''" (ngModelChange)="setNote(a.id, $event)" />
            </div>
            <div class="col-sm-2">
              <button type="button" class="btn btn-coro btn-sm w-100" [disabled]="saving() === a.id" (click)="save(a)">Guardar</button>
            </div>
          </div>
        </div>
      </article>
    } @empty {
      <div class="empty-state">No hay alertas con ese estado.</div>
    }
  `,
})
export class AlertsManagerComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(RealtimeService);

  protected readonly alerts = signal<EpidemicAlert[]>([]);
  protected readonly filter = signal<AlertState | ''>('');
  protected readonly draftStatus = signal<Record<string, AlertState>>({});
  protected readonly notes = signal<Record<string, string>>({});
  protected readonly saving = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly statuses = entries(ALERT_STATUS_LABEL);
  protected readonly statusLabel = ALERT_STATUS_LABEL;
  protected readonly symptomLabel = SYMPTOM_LABEL;
  protected readonly parishLabel = PARISH_LABEL;
  protected readonly when = formatDateTime;

  constructor() {
    this.load();
    merge(this.realtime.alertCreated$, this.realtime.alertUpdated$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load());
  }

  protected setDraft(id: string, status: AlertState): void {
    this.draftStatus.update((d) => ({ ...d, [id]: status }));
  }

  protected setNote(id: string, note: string): void {
    this.notes.update((n) => ({ ...n, [id]: note }));
  }

  protected save(a: EpidemicAlert): void {
    const status = this.draftStatus()[a.id] ?? a.alertState;
    const note = this.notes()[a.id]?.trim() || undefined;
    this.saving.set(a.id);
    this.api
      .updateAlertState(a.id, status, note)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(null);
          this.setNote(a.id, '');
          this.toast.success('Alerta actualizada', `Estado: ${ALERT_STATUS_LABEL[status]}.`);
          this.load();
        },
        error: (err) => {
          this.saving.set(null);
          const e = humanError(err);
          this.toast.error(e.message, e.suggestion);
        },
      });
  }

  load(): void {
    this.api
      .alerts({ alertState: this.filter(), limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.alerts.set(list), error: (err) => this.error.set(humanError(err).message) });
  }
}
