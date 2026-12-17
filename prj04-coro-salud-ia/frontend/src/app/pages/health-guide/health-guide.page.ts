import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import { LocationService } from '../../core/location.service';
import type { DispatchResponse, SafetyInfo } from '../../core/api.models';
import { INTENT_LABEL, SPECIALTY_LABEL, STOCK_BADGE, STOCK_LABEL, formatDistance } from '../../core/labels';
import { LocationBarComponent } from '../../shared/location-bar.component';

interface ChatTurn {
  id: number;
  role: 'user' | 'assistant' | 'error';
  text: string;
  response?: DispatchResponse;
  suggestion?: string;
}

/** Pantalla 1 — Orientador Sanitario RAG (HealthGuideChatView). */
@Component({
  selector: 'coro-health-guide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, LocationBarComponent],
  template: `
    <div class="row g-4">
      <div class="col-lg-8">
        <section class="card border-0 rounded-4 chat-card">
          <div class="card-body p-3 p-lg-4 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-start gap-3">
              <div>
                <span class="eyebrow">Orientador sanitario</span>
                <h1 class="h4 fw-bold mb-1">¿En qué te podemos orientar?</h1>
                <p class="text-secondary small mb-0">
                  Describe síntomas, pregunta dónde atenderte o dónde hay vacunas. No escribas nombres, cédulas ni teléfonos.
                </p>
              </div>
            </div>

            <div class="mt-3"><coro-location-bar [withMap]="false" /></div>

            <div #log class="chat-log mt-3" role="log" aria-live="polite" aria-label="Conversación con el orientador">
              @if (turns().length === 0) {
                <div class="empty-state">
                  <p class="mb-3">Prueba con una de estas consultas:</p>
                  <div class="d-flex flex-wrap gap-2 justify-content-center">
                    @for (s of suggestions; track s) {
                      <button type="button" class="btn btn-sm btn-suggestion" (click)="send(s)">{{ s }}</button>
                    }
                  </div>
                </div>
              }
              @for (turn of turns(); track turn.id) {
                @switch (turn.role) {
                  @case ('user') {
                    <div class="bubble bubble-user"><span class="visually-hidden">Tú: </span>{{ turn.text }}</div>
                  }
                  @case ('error') {
                    <div class="bubble bubble-error" role="alert">
                      <strong>{{ turn.text }}</strong>
                      @if (turn.suggestion) { <div class="small mt-1">{{ turn.suggestion }}</div> }
                    </div>
                  }
                  @default {
                    @if (turn.response; as r) {
                      <article class="bubble bubble-bot" [class.bubble-emergency]="r.redFlag">
                        <div class="d-flex justify-content-between gap-2 mb-1">
                          <strong class="small text-uppercase" [class.text-coro-red]="r.redFlag" [class.text-coro-teal]="!r.redFlag">
                            {{ r.redFlag ? '⚠️ Posible emergencia' : intentLabel[r.intent] }}
                          </strong>
                          @if (r.mode === 'anthropic') { <span class="badge badge-soft-blue">IA</span> }
                        </div>
                        <p class="mb-2 pre-line">{{ displayMessage(r) }}</p>

                        @if (r.redFlag) {
                          <a class="btn btn-danger btn-sm fw-semibold" href="tel:911">Llamar al 911</a>
                        }

                        @if (r.recommendedCenters.length) {
                          <div class="mini-list mt-2">
                            @for (c of r.recommendedCenters; track c.ambulatoryId) {
                              <a class="mini-item" [routerLink]="['/mapa']" [queryParams]="{ centro: c.ambulatoryId }">
                                <span>
                                  <strong>{{ c.name }}</strong>
                                  @if (c.activeGuards.length) {
                                    <small class="d-block text-secondary">Guardia: {{ guardsText(c.activeGuards) }}</small>
                                  }
                                </span>
                                <span class="text-nowrap small">{{ distance(c.distanceMeters) }} →</span>
                              </a>
                            }
                          </div>
                        }

                        @if (r.supplies.length) {
                          <div class="mini-list mt-2">
                            @for (s of r.supplies; track s.ambulatoryId + s.supply) {
                              <a class="mini-item" [routerLink]="['/mapa']" [queryParams]="{ centro: s.ambulatoryId }">
                                <span><strong>{{ s.supply }}</strong><small class="d-block text-secondary">{{ s.center }}</small></span>
                                <span class="badge" [class]="stockBadge[s.stockState]">{{ stockLabel[s.stockState] }}</span>
                              </a>
                            }
                          </div>
                        }

                        @if (r.needsLocation && !loc.hasLocation()) {
                          <button type="button" class="btn btn-outline-coro btn-sm mt-2" (click)="shareAndRetry(turn)">
                            📍 Compartir ubicación y repetir
                          </button>
                        }

                        @if (r.sources.length) {
                          <div class="source-list">
                            <span class="fw-semibold">Fuentes:</span>
                            @for (s of r.sources; track s.documentId) {
                              <span>{{ s.title }}@if (s.isDemo) { <em class="text-secondary"> (demo)</em> }</span>
                            }
                          </div>
                        }
                        <p class="disclaimer mb-0">{{ r.disclaimer }}</p>
                      </article>
                    }
                  }
                }
              }
              @if (loading()) {
                <div class="bubble bubble-bot typing" aria-label="El orientador está respondiendo"><span></span><span></span><span></span></div>
              }
            </div>

            <form class="chat-input mt-3" (ngSubmit)="send(draft())">
              <div class="form-check form-switch mb-2">
                <input class="form-check-input" type="checkbox" role="switch" id="reportMode" [ngModel]="reportMode()" (ngModelChange)="reportMode.set($event)" name="reportMode" />
                <label class="form-check-label small" for="reportMode">
                  Quiero <strong>reportar</strong> varios casos de síntomas en mi comunidad (anónimo)
                </label>
              </div>
              <div class="d-flex gap-2">
                <label for="msg" class="visually-hidden">Tu mensaje</label>
                <textarea
                  #msgBox
                  id="msg"
                  name="msg"
                  class="form-control"
                  rows="2"
                  maxlength="1000"
                  [placeholder]="reportMode() ? 'Ej.: en mi calle varios vecinos tienen fiebre y dolor de cabeza' : 'Ej.: mi hijo tiene fiebre y diarrea desde ayer'"
                  [ngModel]="draft()"
                  (ngModelChange)="draft.set($event)"
                  (keydown.enter)="onEnter($event)"
                ></textarea>
                <button type="submit" class="btn btn-coro px-4" [disabled]="!draft().trim() || loading()">Enviar</button>
              </div>
              <div class="small text-secondary mt-1">{{ draft().length }}/1000 · Tu mensaje no se guarda.</div>
            </form>
          </div>
        </section>
      </div>

      <aside class="col-lg-4">
        <section class="card border-0 rounded-4 mb-4 border-emergency">
          <div class="card-body p-4">
            <span class="eyebrow text-coro-red">Emergencias</span>
            <p class="mb-2">Si hay dolor en el pecho, dificultad para respirar, sangrado abundante, convulsiones o una mordedura de serpiente:</p>
            <p class="fw-semibold mb-3">Acude ya al {{ safety()?.referralHospital ?? 'Hospital Universitario Dr. Alfredo Van Grieken' }} o llama al {{ safety()?.emergencyContacts ?? '911 y 171' }}.</p>
            <a class="btn btn-danger w-100 fw-semibold" href="tel:911">Llamar al 911</a>
          </div>
        </section>

        <section class="card border-0 rounded-4">
          <div class="card-body p-4">
            <span class="eyebrow">Cómo te cuidamos</span>
            <ul class="list-unstyled small mb-0 rules-list">
              <li>Revisamos primero los signos de alarma, antes de cualquier IA.</li>
              <li>No damos diagnósticos ni recetamos medicamentos o dosis.</li>
              <li>Respondemos solo con protocolos de atención primaria cargados.</li>
              <li>Tu mensaje no se guarda; la ubicación solo se usa si la compartes.</li>
            </ul>
            @if (safety(); as s) {
              <details class="mt-3 small">
                <summary class="fw-semibold">Signos de alarma que vigilamos ({{ s.redFlags.length }})</summary>
                <ul class="mt-2 mb-0">
                  @for (f of s.redFlags; track f.id) { <li>{{ f.label }}</li> }
                </ul>
              </details>
            }
          </div>
        </section>
      </aside>
    </div>
  `,
})
export class HealthGuidePage {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly loc = inject(LocationService);
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');

  protected readonly turns = signal<ChatTurn[]>([]);
  protected readonly draft = signal('');
  private readonly msgBox = viewChild<ElementRef<HTMLTextAreaElement>>('msgBox');
  protected readonly loading = signal(false);
  protected readonly reportMode = signal(false);
  protected readonly safety = signal<SafetyInfo | null>(null);

  protected readonly intentLabel = INTENT_LABEL;
  protected readonly stockLabel = STOCK_LABEL;
  protected readonly stockBadge = STOCK_BADGE;
  protected readonly suggestions = [
    'Tengo fiebre, dolor de cabeza y me duelen los ojos',
    'Mi hijo tiene diarrea y vómitos',
    '¿Dónde hay un pediatra de guardia?',
    '¿Dónde hay vacuna antigripal?',
  ];
  private nextId = 1;
  private lastQuestion = '';

  constructor() {
    this.api
      .safety()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (s) => this.safety.set(s), error: () => this.safety.set(null) });
  }

  protected send(text: string): void {
    const message = text.trim();
    if (!message || this.loading()) return;
    this.lastQuestion = message;
    this.push({ role: 'user', text: message });
    this.draft.set('');
    // Se limpia también el elemento: si Enter llega antes de que Angular repinte, el binding no cambia
    // ('' → '') y el texto anterior se quedaba en el cuadro.
    const box = this.msgBox()?.nativeElement;
    if (box) box.value = '';
    this.loading.set(true);

    const location = this.loc.location() ?? undefined;
    this.api
      .dispatch({ message, location, intentHint: this.reportMode() ? 'REPORTAR_SINTOMAS' : undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.loading.set(false);
          this.push({ role: 'assistant', text: response.message, response });
          if (response.intent === 'REPORTAR_SINTOMAS' && !response.needsLocation) this.reportMode.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          const e = humanError(err);
          this.push({ role: 'error', text: e.message, suggestion: e.suggestion ?? e.details?.join(' · ') });
        },
      });
  }

  protected async shareAndRetry(turn: ChatTurn): Promise<void> {
    if (await this.loc.locate()) {
      const index = this.turns().findIndex((t) => t.id === turn.id);
      const question = this.turns()[index - 1]?.text ?? this.lastQuestion;
      this.send(question);
    }
  }

  protected onEnter(event: Event): void {
    const e = event as KeyboardEvent;
    if (e.shiftKey || e.isComposing) return;
    e.preventDefault();
    // Mismo camino que el botón Enviar (ngSubmit); no envía mientras se compone un acento (IME).
    (e.target as HTMLTextAreaElement).form?.requestSubmit();
  }

  /**
   * El backend incluye la lista de centros/insumos en el texto (útil para clientes
   * de solo texto). Aquí se muestran como tarjetas, así que se quitan del párrafo.
   */
  protected displayMessage(r: DispatchResponse): string {
    if (!r.recommendedCenters.length && !r.supplies.length) return r.message;
    const lines = r.message.split('\n');
    const kept = lines.filter((line, i) => {
      if (line.trim().startsWith('•')) return false;
      const nextIsBullet = lines[i + 1]?.trim().startsWith('•');
      return !(line.trim().endsWith(':') && nextIsBullet);
    });
    return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim() || INTENT_LABEL[r.intent];
  }

  protected distance = formatDistance;
  protected guardsText = (guards: string[]) =>
    guards.map((g) => SPECIALTY_LABEL[g as keyof typeof SPECIALTY_LABEL] ?? g).join(', ');

  private push(turn: Omit<ChatTurn, 'id'>): void {
    this.turns.update((list) => [...list, { ...turn, id: this.nextId++ }]);
    setTimeout(() => {
      const el = this.log().nativeElement;
      el.scrollTop = el.scrollHeight;
    });
  }
}
