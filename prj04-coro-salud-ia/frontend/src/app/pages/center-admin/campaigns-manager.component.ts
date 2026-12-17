import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { RealtimeService } from '../../core/realtime.service';
import { ToastService } from '../../core/toast.service';
import type { Ambulatory, Campaign, CampaignType, Parish } from '../../core/api.models';
import { CAMPAIGN_STATUS_LABEL, CAMPAIGN_TYPE_LABEL, PARISH_LABEL, entries, formatDateTime, summaryText, vetInputToIso } from '../../core/labels';

/** Programación de jornadas preventivas con aviso automático a los comités (Prompt 3.1). */
@Component({
  selector: 'coro-campaigns-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row g-4">
      <div class="col-lg-5">
        <h2 class="h5 fw-bold">Programar jornada</h2>
        <p class="small text-secondary">Al guardarla se avisa automáticamente a los comités de salud de las parroquias elegidas.</p>
        <form (ngSubmit)="create()">
          <div class="row g-2">
            <div class="col-5">
              <label class="form-label small fw-semibold" for="c-type">Tipo</label>
              <select id="c-type" name="type" class="form-select form-select-sm" [ngModel]="type()" (ngModelChange)="type.set($event)">
                @for (t of types; track t[0]) { <option [value]="t[0]">{{ t[1] }}</option> }
              </select>
            </div>
            <div class="col-7">
              <label class="form-label small fw-semibold" for="c-title">Título</label>
              <input id="c-title" name="title" class="form-control form-control-sm" maxlength="150" [ngModel]="title()" (ngModelChange)="title.set($event)" />
            </div>
          </div>
          <label class="form-label small fw-semibold mt-2" for="c-center">Centro</label>
          <select id="c-center" name="center" class="form-select form-select-sm" [ngModel]="centerId()" (ngModelChange)="centerId.set($event)" [disabled]="isCoordinator()">
            <option value="">— Fuera de un centro (indica el lugar) —</option>
            @for (c of centers(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
          </select>
          @if (!centerId()) {
            <label class="form-label small fw-semibold mt-2" for="c-place">Lugar</label>
            <input id="c-place" name="place" class="form-control form-control-sm" maxlength="200" placeholder="Ej.: Plaza Falcón, escuela, casa comunal" [ngModel]="place()" (ngModelChange)="place.set($event)" />
          }
          <fieldset class="mt-2">
            <legend class="form-label small fw-semibold mb-1">Parroquias a avisar</legend>
            <div class="d-flex flex-wrap gap-2">
              @for (p of parishOptions; track p[0]) {
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" [id]="'p-' + p[0]" [checked]="parishes().includes(p[0])" (change)="toggleParish(p[0])" />
                  <label class="form-check-label small" [for]="'p-' + p[0]">{{ p[1] }}</label>
                </div>
              }
            </div>
          </fieldset>
          <div class="row g-2 mt-1">
            <div class="col-6">
              <label class="form-label small fw-semibold" for="c-start">Inicio (hora de Venezuela)</label>
              <input id="c-start" name="start" type="datetime-local" class="form-control form-control-sm" [ngModel]="start()" (ngModelChange)="start.set($event)" />
            </div>
            <div class="col-6">
              <label class="form-label small fw-semibold" for="c-end">Fin</label>
              <input id="c-end" name="end" type="datetime-local" class="form-control form-control-sm" [ngModel]="end()" (ngModelChange)="end.set($event)" />
            </div>
          </div>
          <label class="form-label small fw-semibold mt-2" for="c-target">Dirigida a (opcional)</label>
          <input id="c-target" name="target" class="form-control form-control-sm" maxlength="120" placeholder="Ej.: niños menores de 5 años" [ngModel]="targetGroup()" (ngModelChange)="targetGroup.set($event)" />
          <label class="form-label small fw-semibold mt-2" for="c-desc">Descripción (opcional)</label>
          <textarea id="c-desc" name="desc" class="form-control form-control-sm" rows="3" maxlength="1000" [ngModel]="description()" (ngModelChange)="description.set($event)"></textarea>
          <div class="form-check form-switch mt-2">
            <input class="form-check-input" type="checkbox" role="switch" id="c-notify" name="notify" [ngModel]="notify()" (ngModelChange)="notify.set($event)" />
            <label class="form-check-label small" for="c-notify">Avisar a los comités ahora</label>
          </div>
          @if (problem(); as p) { <div class="small text-coro-red mt-1" role="alert">{{ p }}</div> }
          <button type="submit" class="btn btn-coro btn-sm mt-2" [disabled]="saving() || !!problem()">{{ saving() ? 'Programando…' : 'Programar jornada' }}</button>
        </form>
      </div>

      <div class="col-lg-7">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h2 class="h5 fw-bold mb-0">Jornadas</h2>
          <div class="form-check form-switch mb-0">
            <input class="form-check-input" type="checkbox" role="switch" id="c-past" [ngModel]="includePast()" (ngModelChange)="includePast.set($event); load()" />
            <label class="form-check-label small" for="c-past">Incluir pasadas y canceladas</label>
          </div>
        </div>
        @for (c of campaigns(); track c.id) {
          <article class="card border-0 rounded-4 mb-2">
            <div class="card-body p-3">
              <div class="d-flex flex-wrap justify-content-between gap-2">
                <strong>{{ c.title }}</strong>
                <span class="d-flex gap-1">
                  <span class="badge badge-soft-blue">{{ typeLabel[c.type] }}</span>
                  <span class="badge" [class]="c.campaignState === 'CANCELADA' ? 'badge-soft-red' : 'badge-soft-green'">{{ statusLabel[c.campaignState] }}</span>
                </span>
              </div>
              <div class="small text-secondary">
                {{ when(c.startsAt) }} · {{ c.ambulatory?.name ?? c.place }} · {{ parishText(c.parishes) }}
              </div>
              <div class="small mt-1">{{ c.notifiedAt ? 'Comités avisados ' + when(c.notifiedAt) : 'Comités sin avisar' }}@if (c.isDemoData) { · demo }</div>
              @if (c.campaignState === 'PROGRAMADA' || c.campaignState === 'EN_CURSO') {
                <div class="d-flex gap-2 mt-2">
                  <button type="button" class="btn btn-outline-coro btn-sm" (click)="notifyAgain(c)">Avisar a comités pendientes</button>
                  <button type="button" class="btn btn-link btn-sm text-coro-red" (click)="cancel(c)">Suspender</button>
                </div>
              }
            </div>
          </article>
        } @empty {
          <div class="empty-state">No hay jornadas programadas.</div>
        }
      </div>
    </div>
  `,
})
export class CampaignsManagerComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(RealtimeService);

  protected readonly campaigns = signal<Campaign[]>([]);
  protected readonly centers = signal<Ambulatory[]>([]);
  protected readonly includePast = signal(false);
  protected readonly saving = signal(false);

  protected readonly type = signal<CampaignType>('VACUNACION');
  protected readonly title = signal('');
  protected readonly centerId = signal(this.auth.user()?.role === 'coordinador_ambulatorio' ? (this.auth.user()?.ambulatoryId ?? '') : '');
  protected readonly place = signal('');
  protected readonly parishes = signal<Parish[]>([]);
  protected readonly start = signal('');
  protected readonly end = signal('');
  protected readonly targetGroup = signal('');
  protected readonly description = signal('');
  protected readonly notify = signal(true);

  protected readonly types = entries(CAMPAIGN_TYPE_LABEL);
  protected readonly parishOptions = entries(PARISH_LABEL);
  protected readonly typeLabel = CAMPAIGN_TYPE_LABEL;
  protected readonly statusLabel = CAMPAIGN_STATUS_LABEL;
  protected readonly when = formatDateTime;
  protected readonly isCoordinator = computed(() => this.auth.user()?.role === 'coordinador_ambulatorio');

  protected readonly problem = computed(() => {
    if (this.title().trim().length < 5) return 'Escribe un título de al menos 5 caracteres.';
    if (!this.centerId() && !this.place().trim()) return 'Indica el centro o el lugar.';
    if (this.parishes().length === 0) return 'Elige al menos una parroquia.';
    if (!this.start() || !this.end()) return 'Indica inicio y fin.';
    if (vetInputToIso(this.end()) <= vetInputToIso(this.start())) return 'La jornada debe terminar después de empezar.';
    if (new Date(vetInputToIso(this.end())) <= new Date()) return 'La jornada ya terminó.';
    return null;
  });

  constructor() {
    this.load();
    this.api
      .ambulatories({ limit: 100, maxDistance: 50000 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (c) => this.centers.set(c) });
    this.realtime.campaignUpdated$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  protected parishText = (list: Parish[]) => list.map((p) => PARISH_LABEL[p]).join(', ');

  protected toggleParish(p: Parish): void {
    this.parishes.update((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));
  }

  protected create(): void {
    if (this.problem()) return;
    this.saving.set(true);
    this.api
      .createCampaign({
        type: this.type(),
        title: this.title().trim(),
        description: this.description().trim() || undefined,
        ambulatoryId: this.centerId() || undefined,
        place: this.place().trim() || undefined,
        parishes: this.parishes(),
        startsAt: vetInputToIso(this.start()),
        endsAt: vetInputToIso(this.end()),
        targetGroup: this.targetGroup().trim() || undefined,
        notify: this.notify(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.saving.set(false);
          this.toast.success('Jornada programada', summaryText(r.notifications));
          this.title.set('');
          this.description.set('');
          this.targetGroup.set('');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  protected notifyAgain(c: Campaign): void {
    this.api
      .notifyCampaign(c.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.toast.success('Avisos revisados', summaryText(r.notifications));
          this.load();
        },
        error: (err) => this.toast.error(humanError(err).message),
      });
  }

  protected cancel(c: Campaign): void {
    if (!confirm(`¿Suspender "${c.title}"? Se avisará a los comités.`)) return;
    this.api
      .updateCampaignState(c.id, 'CANCELADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.toast.success('Jornada suspendida', summaryText(r.notifications));
          this.load();
        },
        error: (err) => this.toast.error(humanError(err).message),
      });
  }

  load(): void {
    this.api
      .campaigns({ includePast: this.includePast(), limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.campaigns.set(list), error: (err) => this.toast.error(humanError(err).message) });
  }
}
