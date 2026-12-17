import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { RealtimeService } from '../../core/realtime.service';
import { ToastService } from '../../core/toast.service';
import type { Channel, Committee, NotificationItem, NotificationState, NotificationsResponse, Parish } from '../../core/api.models';
import { CHANNEL_LABEL, NOTIFICATION_STATUS_BADGE, PARISH_LABEL, entries, summaryText, timeAgo } from '../../core/labels';

/** Comités de salud, aviso manual y bandeja de salida del conector (Prompt 3.1). */
@Component({
  selector: 'coro-notices-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row g-4">
      <div class="col-lg-5">
        <h2 class="h5 fw-bold">Aviso a comités</h2>
        <p class="small text-secondary">Mensaje preventivo libre. No puede incluir medicamentos, dosis ni diagnósticos.</p>
        <form (ngSubmit)="send()">
          <fieldset>
            <legend class="form-label small fw-semibold mb-1">Parroquias</legend>
            <div class="d-flex flex-wrap gap-2">
              @for (p of parishOptions; track p[0]) {
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" [id]="'b-' + p[0]" [checked]="parishes().includes(p[0])" (change)="toggleParish(p[0])" />
                  <label class="form-check-label small" [for]="'b-' + p[0]">{{ p[1] }}</label>
                </div>
              }
            </div>
          </fieldset>
          <label class="form-label small fw-semibold mt-2" for="b-title">Título</label>
          <input id="b-title" name="title" class="form-control form-control-sm" maxlength="120" [ngModel]="title()" (ngModelChange)="title.set($event)" />
          <label class="form-label small fw-semibold mt-2" for="b-msg">Mensaje</label>
          <textarea id="b-msg" name="msg" class="form-control form-control-sm" rows="4" maxlength="1500" [ngModel]="message()" (ngModelChange)="message.set($event)"></textarea>
          <button type="submit" class="btn btn-coro btn-sm mt-2" [disabled]="sending() || parishes().length === 0 || title().trim().length < 5 || message().trim().length < 10">
            {{ sending() ? 'Enviando…' : 'Enviar aviso' }}
          </button>
        </form>

        <h2 class="h5 fw-bold mt-4">Comités de salud</h2>
        @for (c of committees(); track c.id) {
          <div class="d-flex justify-content-between align-items-start gap-2 border-bottom py-2">
            <div class="small">
              <strong>{{ c.name }}</strong>@if (!c.status) { <span class="badge badge-soft-red ms-1">Inactivo</span> }
              <div class="text-secondary">{{ parishText(c.parishes) }} · recibe {{ c.subscriptions.join(', ').toLowerCase() }}</div>
              <div class="text-secondary">@for (k of c.contacts; track $index) { <span class="me-2">{{ channelLabel[k.channel] }}: {{ k.target }}</span> }</div>
            </div>
            @if (isAdmin()) {
              <button type="button" class="btn btn-link btn-sm" (click)="toggleCommittee(c)">{{ c.status ? 'Desactivar' : 'Activar' }}</button>
            }
          </div>
        } @empty {
          <div class="empty-state">No hay comités registrados.</div>
        }

        @if (isAdmin()) {
          <details class="mt-3">
            <summary class="fw-semibold small">+ Registrar comité</summary>
            <form class="mt-2" (ngSubmit)="createCommittee()">
              <label class="form-label small fw-semibold" for="n-name">Nombre</label>
              <input id="n-name" name="nname" class="form-control form-control-sm" maxlength="120" [ngModel]="newName()" (ngModelChange)="newName.set($event)" />
              <fieldset class="mt-2">
                <legend class="form-label small fw-semibold mb-1">Parroquias</legend>
                <div class="d-flex flex-wrap gap-2">
                  @for (p of parishOptions; track p[0]) {
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" [id]="'n-' + p[0]" [checked]="newParishes().includes(p[0])" (change)="toggleNewParish(p[0])" />
                      <label class="form-check-label small" [for]="'n-' + p[0]">{{ p[1] }}</label>
                    </div>
                  }
                </div>
              </fieldset>
              <div class="row g-2 mt-1">
                <div class="col-5">
                  <label class="form-label small fw-semibold" for="n-ch">Canal</label>
                  <select id="n-ch" name="nch" class="form-select form-select-sm" [ngModel]="newChannel()" (ngModelChange)="newChannel.set($event)">
                    @for (ch of channels; track ch[0]) { <option [value]="ch[0]">{{ ch[1] }}</option> }
                  </select>
                </div>
                <div class="col-7">
                  <label class="form-label small fw-semibold" for="n-target">Destino</label>
                  <input id="n-target" name="ntarget" class="form-control form-control-sm" [placeholder]="targetHint()" [ngModel]="newTarget()" (ngModelChange)="newTarget.set($event)" />
                </div>
              </div>
              <button type="submit" class="btn btn-outline-coro btn-sm mt-2" [disabled]="!newName().trim() || newParishes().length === 0 || !newTarget().trim()">Registrar comité</button>
            </form>
          </details>
        }
      </div>

      <div class="col-lg-7">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 class="h5 fw-bold mb-0">Bandeja de avisos</h2>
          <select class="form-select form-select-sm w-auto" aria-label="Filtrar avisos por estado" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); load()">
            <option value="">Todos</option>
            <option value="ENVIADO">Enviados</option>
            <option value="SIMULADO">Simulados</option>
            <option value="FALLIDO">Fallidos</option>
          </select>
        </div>
        @if (inbox(); as box) {
          <div class="ethical-note mb-2 small">
            Modo de entrega: <strong>{{ box.delivery === 'real' ? 'real (los avisos salen por Telegram, correo o webhook)' : 'simulado (se registran sin salir del servidor)' }}</strong>.
            @for (t of totalsList(); track t[0]) { <span class="badge ms-1" [class]="statusBadge[t[0]]">{{ t[0] }} {{ t[1] }}</span> }
          </div>
          @for (n of box.data; track n.id) {
            <article class="border rounded-3 p-2 mb-2 small notice-item">
              <div class="d-flex justify-content-between gap-2">
                <strong>{{ n.title }}</strong>
                <span class="badge" [class]="statusBadge[n.notificationState]">{{ n.notificationState }}</span>
              </div>
              <div class="text-secondary">{{ n.committeeName }} · {{ channelLabel[n.channel] }} {{ n.target }} · {{ ago(n.createdAt) }}@if (n.attempts > 1) { · {{ n.attempts }} intentos }</div>
              @if (n.lastError) { <div class="text-coro-red">{{ n.lastError }}</div> }
              <details><summary>Ver mensaje</summary><p class="pre-line mb-0 mt-1">{{ n.message }}</p></details>
              @if (n.notificationState === 'FALLIDO') {
                <button type="button" class="btn btn-link btn-sm p-0" (click)="retry(n)">Reintentar</button>
              }
            </article>
          } @empty {
            <div class="empty-state">Todavía no se han enviado avisos.</div>
          }
        }
      </div>
    </div>
  `,
})
export class NoticesManagerComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(RealtimeService);

  protected readonly committees = signal<Committee[]>([]);
  protected readonly inbox = signal<NotificationsResponse | null>(null);
  protected readonly statusFilter = signal<NotificationState | ''>('');
  protected readonly parishes = signal<Parish[]>([]);
  protected readonly title = signal('');
  protected readonly message = signal('');
  protected readonly sending = signal(false);

  protected readonly newName = signal('');
  protected readonly newParishes = signal<Parish[]>([]);
  protected readonly newChannel = signal<Channel>('TELEGRAM');
  protected readonly newTarget = signal('');

  protected readonly parishOptions = entries(PARISH_LABEL);
  protected readonly channels = entries(CHANNEL_LABEL);
  protected readonly channelLabel = CHANNEL_LABEL;
  protected readonly statusBadge = NOTIFICATION_STATUS_BADGE;
  protected readonly ago = timeAgo;
  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'admin');
  protected readonly totalsList = computed(() => Object.entries(this.inbox()?.totals ?? {}) as Array<[NotificationState, number]>);
  protected readonly targetHint = computed(
    () => ({ TELEGRAM: 'chat_id o @canal', EMAIL: 'correo@ejemplo.com', WEBHOOK: 'https://…', REGISTRO: 'bandeja' })[this.newChannel()],
  );

  constructor() {
    this.loadCommittees();
    this.load();
    this.realtime.notificationsDispatched$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  protected parishText = (list: Parish[]) => list.map((p) => PARISH_LABEL[p]).join(', ');

  protected toggleParish(p: Parish): void {
    this.parishes.update((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]));
  }

  protected toggleNewParish(p: Parish): void {
    this.newParishes.update((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]));
  }

  protected send(): void {
    this.sending.set(true);
    this.api
      .broadcast({ parishes: this.parishes(), title: this.title().trim(), message: this.message().trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.sending.set(false);
          this.toast.success('Aviso enviado', summaryText(s));
          this.title.set('');
          this.message.set('');
          this.load();
        },
        error: (err) => {
          this.sending.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  protected retry(n: NotificationItem): void {
    this.api
      .retryNotification(n.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          if (r.notificationState === 'FALLIDO') this.toast.error('Sigue fallando', r.lastError);
          else this.toast.success('Aviso entregado');
          this.load();
        },
        error: (err) => this.toast.error(humanError(err).message),
      });
  }

  protected toggleCommittee(c: Committee): void {
    this.api
      .setCommitteeActive(c.id, !c.status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.loadCommittees(), error: (err) => this.toast.error(humanError(err).message) });
  }

  protected createCommittee(): void {
    this.api
      .createCommittee({
        name: this.newName().trim(),
        parishes: this.newParishes(),
        contacts: [{ channel: this.newChannel(), target: this.newTarget().trim() }],
        subscriptions: ['ALERTA', 'JORNADA', 'AVISO'],
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Comité registrado');
          this.newName.set('');
          this.newTarget.set('');
          this.newParishes.set([]);
          this.loadCommittees();
        },
        error: (err) => {
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  load(): void {
    this.api
      .notifications({ notificationState: this.statusFilter(), limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => this.inbox.set(r), error: (err) => this.toast.error(humanError(err).message) });
  }

  private loadCommittees(): void {
    this.api
      .committees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (c) => this.committees.set(c), error: (err) => this.toast.error(humanError(err).message) });
  }
}
