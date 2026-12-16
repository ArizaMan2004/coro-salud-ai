import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, OrientationResponse, SafetyInfo } from '../../../api.service';

@Component({
  selector: 'app-orientation',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="row g-4">
      <div class="col-lg-8">
        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-4 p-lg-5">
            <div class="d-flex justify-content-between align-items-start gap-3 mb-2">
              <div>
                <span class="eyebrow">ORIENTACIÓN PREVENTIVA</span>
                <h1 class="h3 fw-bold mb-2">¿Cómo podemos orientarte?</h1>
                <p class="text-secondary mb-0">Describe una consulta general. No incluyas nombres, teléfonos, direcciones ni información que te identifique.</p>
              </div>
              <span class="icon-mark" aria-hidden="true">i</span>
            </div>

            <label for="question" class="form-label fw-semibold mt-4">Tu consulta</label>
            <textarea
              id="question"
              class="form-control form-control-lg"
              rows="4"
              maxlength="1200"
              [ngModel]="question()"
              (ngModelChange)="question.set($event)"
              placeholder="Por ejemplo: ¿cómo reducir los criaderos de mosquitos en mi casa?"
            ></textarea>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
              <span class="small text-secondary">{{ question().length }} / 1200 · El texto no se guarda en la base de datos.</span>
              <button type="button" class="btn btn-coro px-4" (click)="ask()" [disabled]="!question().trim() || loading()">
                {{ loading() ? 'Consultando…' : 'Consultar orientación' }}
              </button>
            </div>

            <div class="d-flex flex-wrap gap-2 mt-4">
              @for (item of suggestions; track item) {
                <button type="button" class="btn btn-sm btn-suggestion" (click)="useSuggestion(item)">{{ item }}</button>
              }
            </div>

            @if (error()) {
              <div class="alert alert-danger mt-4 mb-0" role="alert">
                No fue posible conectar con el servicio. Si se trata de una emergencia, acude al hospital o llama al 911 / 171 ahora.
              </div>
            }

            @if (answer(); as result) {
              <div class="response-card mt-4" [class.response-emergency]="result.emergency" [class.response-blocked]="result.blocked" role="status" aria-live="polite">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <strong>
                    {{ result.emergency ? 'Atención de emergencia inmediata' : result.blocked ? 'Consulta no disponible' : 'Orientación preventiva' }}
                  </strong>
                  @if (result.mode) { <span class="badge badge-soft-blue">{{ result.mode }}</span> }
                </div>
                <p class="mt-2 mb-2">{{ result.response }}</p>
                @if (result.facilityPriority) {
                  <p class="small mb-2"><strong>Derivación prioritaria:</strong> {{ result.facilityPriority }} · Emergencias 911 / 171.</p>
                }
                @if (result.sources?.length) {
                  <div class="source-list">
                    <span class="fw-semibold">Fuentes aprobadas:</span>
                    @for (source of result.sources; track source.source) {
                      <a [href]="source.source" target="_blank" rel="noreferrer">{{ source.title }}</a>
                    }
                  </div>
                }
                <p class="disclaimer mb-0">{{ result.disclaimer }}</p>
              </div>
            }

            <div class="ethical-note mt-4">
              <strong>Límites del sistema.</strong> No ofrece diagnósticos, medicamentos ni dosis. Las banderas rojas se derivan antes de consultar cualquier modelo.
            </div>
          </div>
        </section>
      </div>

      <div class="col-lg-4">
        <section class="card border-0 shadow-sm rounded-4 mb-4">
          <div class="card-body p-4">
            <span class="eyebrow">REGLAS DE SEGURIDAD</span>
            <h2 class="h5 fw-bold">Atención responsable</h2>
            @if (safety(); as info) {
              <ul class="list-unstyled small mb-3">
                @for (rule of info.rules; track rule) {
                  <li class="d-flex gap-2 mb-2"><span class="text-coro-teal">✓</span><span>{{ rule }}</span></li>
                }
              </ul>
              <div class="rounded-3 p-3 bg-coro-red-soft">
                <div class="fw-semibold text-coro-red">Emergencias</div>
                <p class="small mb-0">Llama al <strong>911</strong> o al <strong>171</strong> y acude al <strong>{{ info.referralHospital }}</strong>.</p>
              </div>
            } @else {
              <p class="small text-secondary mb-0">Cargando reglas de seguridad…</p>
            }
          </div>
        </section>

        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-4">
            <span class="eyebrow">CÓMO FUNCIONA</span>
            <h2 class="h5 fw-bold">Protocolos aprobados</h2>
            <p class="small text-secondary mb-3">La orientación se construye con protocolos de atención primaria cargados en MongoDB. Si no hay coincidencia suficiente, el sistema prefiere no responder antes que inventar.</p>
            <div class="d-flex flex-wrap gap-2">
              <span class="badge badge-soft-green">Dengue</span>
              <span class="badge badge-soft-green">Diarrea</span>
              <span class="badge badge-soft-blue">Respiratorio</span>
              <span class="badge badge-soft-blue">Vacunas</span>
              <span class="badge badge-soft-amber">Prenatal</span>
              <span class="badge badge-soft-amber">Crónicos</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class OrientationComponent {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly question = signal('');
  readonly answer = signal<OrientationResponse | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly safety = signal<SafetyInfo | null>(null);
  readonly suggestions = [
    '¿Cómo evito los criaderos de mosquitos?',
    '¿Cómo preparar agua segura en casa?',
    '¿Qué señales de alarma hay en el embarazo?',
    '¿Cómo prevenir la diarrea en niños?',
  ];

  constructor() {
    this.api.safety().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: info => this.safety.set(info),
      error: () => this.safety.set(null),
    });
  }

  ask() {
    const text = this.question().trim();
    if (!text || this.loading()) return;
    this.loading.set(true);
    this.error.set(false);
    this.answer.set(null);
    this.api.orient(text).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: result => {
        this.answer.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  useSuggestion(text: string) {
    this.question.set(text);
    this.ask();
  }
}
