import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import type { DeliveryVerification } from '../../core/api.models';
import { formatDateTime } from '../../core/labels';

/** /verificar/:code — lo abre la cámara del teléfono al leer el QR del comprobante. */
@Component({
  selector: 'coro-verify-delivery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row justify-content-center">
      <div class="col-md-8 col-lg-6">
        <section class="card border-0 rounded-4">
          <div class="card-body p-4">
            <span class="eyebrow">Comprobante de entrega</span>
            <h1 class="h4 fw-bold">Verificar entrega de insumos</h1>
            <form class="d-flex gap-2 mt-3" (ngSubmit)="go()">
              <label class="visually-hidden" for="v-code">Código del comprobante</label>
              <input id="v-code" name="code" class="form-control font-monospace" placeholder="Código de 12 caracteres" maxlength="80" [ngModel]="draft()" (ngModelChange)="draft.set($event)" />
              <button type="submit" class="btn btn-coro" [disabled]="!draft().trim()">Verificar</button>
            </form>
            @if (loading()) { <p class="small text-secondary mt-3" role="status">Verificando…</p> }
            @if (error(); as e) { <div class="alert alert-warning small mt-3" role="alert">{{ e }}</div> }
            @if (result(); as r) {
              <div class="response-card mt-3" [class.response-emergency]="!r.valid" role="status">
                <strong class="fs-5">{{ r.valid ? '✅ Comprobante válido' : '❌ Comprobante no válido' }}</strong>
                <p class="mb-2">{{ r.message }}</p>
                @if (r.delivery; as d) {
                  <dl class="row small mb-0">
                    <dt class="col-4">Insumo</dt><dd class="col-8">{{ d.supply?.name }}</dd>
                    <dt class="col-4">Cantidad</dt><dd class="col-8">{{ d.quantity }}</dd>
                    <dt class="col-4">Centro</dt><dd class="col-8">{{ d.center?.name }}</dd>
                    <dt class="col-4">Fecha</dt><dd class="col-8">{{ when(d.deliveredAt) }}</dd>
                    @if (d.voidReason) { <dt class="col-4">Anulación</dt><dd class="col-8">{{ d.voidReason }}</dd> }
                  </dl>
                }
              </div>
            }
            <p class="small text-secondary mt-3 mb-0">El comprobante no contiene datos personales: solo qué se entregó, cuánto, dónde y cuándo.</p>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class VerifyDeliveryPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly code = input<string | undefined>();
  protected readonly draft = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<DeliveryVerification | null>(null);
  protected readonly when = formatDateTime;

  constructor() {
    effect(() => {
      const code = this.code();
      if (code) untracked(() => {
        this.draft.set(code);
        this.verify(code);
      });
    });
  }

  protected go(): void {
    const code = this.draft().trim();
    if (code) this.router.navigate(['/verificar', code.toUpperCase()]);
  }

  private verify(code: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);
    this.api
      .verifyDelivery(code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.loading.set(false);
          this.result.set(r);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(humanError(err).message);
        },
      });
  }
}
