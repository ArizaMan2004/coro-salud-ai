import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import QRCode from 'qrcode';
import { ApiService, humanError } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import type { DeliveryReceipt, StockItem } from '../../core/api.models';
import { formatDateTime } from '../../core/labels';

/**
 * Registro de entregas de insumos con comprobante QR (Prompt 4.1).
 * El QR lleva la URL pública de verificación; la app móvil o cualquier cámara lo comprueba.
 */
@Component({
  selector: 'coro-deliveries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <h3 class="h6 fw-bold">Entregas con comprobante QR</h3>
    <p class="small text-secondary">Registra la entrega de un insumo: se descuenta del inventario y se genera un comprobante verificable. No se guardan datos de la persona.</p>
    <form class="row g-2 align-items-end" (ngSubmit)="create()">
      <div class="col-sm-5">
        <label class="form-label small fw-semibold" for="d-supply">Insumo</label>
        <select id="d-supply" name="supply" class="form-select form-select-sm" [ngModel]="supplyId()" (ngModelChange)="supplyId.set($event)">
          <option value="">Elige…</option>
          @for (s of available(); track s.supply.id) { <option [value]="s.supply.id">{{ s.supply.name }} (quedan {{ s.quantity }})</option> }
        </select>
      </div>
      <div class="col-sm-2">
        <label class="form-label small fw-semibold" for="d-qty">Cantidad</label>
        <input id="d-qty" name="qty" type="number" min="1" class="form-control form-control-sm" [ngModel]="quantity()" (ngModelChange)="quantity.set(+$event)" />
      </div>
      <div class="col-sm-3">
        <label class="form-label small fw-semibold" for="d-notes">Nota (opcional)</label>
        <input id="d-notes" name="notes" maxlength="200" class="form-control form-control-sm" [ngModel]="notes()" (ngModelChange)="notes.set($event)" />
      </div>
      <div class="col-sm-2">
        <button type="submit" class="btn btn-coro btn-sm w-100" [disabled]="saving() || !supplyId() || quantity() < 1">Registrar</button>
      </div>
    </form>

    @if (receipt(); as r) {
      <div class="receipt mt-3" id="comprobante">
        <img [src]="qrDataUrl()" width="160" height="160" alt="Código QR del comprobante {{ r.code }}" />
        <div>
          <strong>Comprobante de entrega</strong>
          <div class="small">{{ r.supply?.name }} × {{ r.quantity }}</div>
          <div class="small">{{ r.center?.name }} · {{ when(r.deliveredAt) }}</div>
          <div class="font-monospace fs-5 mt-1">{{ r.code }}</div>
          <div class="small text-secondary">Verifica en la app Coro Salud o en {{ r.qrPayload }}</div>
          <button type="button" class="btn btn-outline-coro btn-sm mt-2 no-print" (click)="print()">Imprimir</button>
        </div>
      </div>
    }

    @if (recent().length) {
      <div class="table-responsive mt-3">
        <table class="table table-sm align-middle small">
          <thead><tr><th>Código</th><th>Insumo</th><th>Fecha</th><th>Estado</th><th>Verificado</th><th></th></tr></thead>
          <tbody>
            @for (d of recent(); track d.id) {
              <tr>
                <td class="font-monospace">{{ d.code }}</td>
                <td>{{ d.supply?.name }} × {{ d.quantity }}</td>
                <td>{{ when(d.deliveredAt) }}</td>
                <td><span class="badge" [class]="d.deliveryState === 'VALIDA' ? 'badge-soft-green' : 'badge-soft-red'">{{ d.deliveryState === 'VALIDA' ? 'Válido' : 'Anulado' }}</span></td>
                <td>{{ d.verifications }} vez/veces</td>
                <td>@if (d.deliveryState === 'VALIDA') { <button type="button" class="btn btn-link btn-sm text-coro-red p-0" (click)="voidOne(d)">Anular</button> }</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class DeliveriesComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ambulatoryId = input.required<string>();
  readonly stock = input<StockItem[]>([]);
  /** Avisa al editor para recargar el inventario tras entregar o anular. */
  readonly stockChanged = output<void>();

  protected readonly supplyId = signal('');
  protected readonly quantity = signal(1);
  protected readonly notes = signal('');
  protected readonly saving = signal(false);
  protected readonly receipt = signal<DeliveryReceipt | null>(null);
  protected readonly qrDataUrl = signal('');
  protected readonly recent = signal<DeliveryReceipt[]>([]);
  protected readonly when = formatDateTime;

  protected readonly available = () => this.stock().filter((s) => s.quantity > 0);

  constructor() {
    effect(() => {
      const id = this.ambulatoryId();
      untracked(() => {
        this.receipt.set(null);
        this.loadRecent(id);
      });
    });
  }

  protected create(): void {
    this.saving.set(true);
    this.api
      .createDelivery(this.ambulatoryId(), { supplyId: this.supplyId(), quantity: this.quantity(), notes: this.notes().trim() || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: async (r) => {
          this.saving.set(false);
          this.qrDataUrl.set(await QRCode.toDataURL(r.qrPayload ?? r.code ?? '', { width: 320, margin: 1, errorCorrectionLevel: 'M' }));
          this.receipt.set(r);
          this.notes.set('');
          this.quantity.set(1);
          this.toast.success('Entrega registrada', `Comprobante ${r.code}. El inventario se actualizó.`);
          this.loadRecent(this.ambulatoryId());
          this.stockChanged.emit();
        },
        error: (err) => {
          this.saving.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  protected voidOne(d: DeliveryReceipt): void {
    const reason = prompt(`Motivo para anular el comprobante ${d.code}:`);
    if (!reason || reason.trim().length < 5 || !d.id) return;
    this.api
      .voidDelivery(d.id, reason.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Comprobante anulado', 'La existencia volvió al inventario.');
          this.loadRecent(this.ambulatoryId());
          this.stockChanged.emit();
        },
        error: (err) => this.toast.error(humanError(err).message),
      });
  }

  protected print(): void {
    window.print();
  }

  private loadRecent(id: string): void {
    this.api
      .deliveries(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.recent.set(list.slice(0, 10)), error: () => this.recent.set([]) });
  }
}
