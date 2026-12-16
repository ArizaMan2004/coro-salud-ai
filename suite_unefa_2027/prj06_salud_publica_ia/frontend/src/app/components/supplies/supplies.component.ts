import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, Supply, SupplyVerification } from '../../../api.service';

@Component({
  selector: 'app-supplies',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="card border-0 shadow-sm rounded-4 mb-4">
      <div class="card-body p-4 p-lg-5">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <span class="eyebrow">RECURSOS ESENCIALES</span>
            <h1 class="h3 fw-bold mb-2">Insumos y vacunas</h1>
            <p class="text-secondary mb-0">Inventario institucional con trazabilidad por código QR. El catálogo no confirma existencias en tiempo real: llama al establecimiento antes de trasladarte.</p>
          </div>
          <span class="badge badge-soft-blue align-self-start">{{ supplies().length }} registros</span>
        </div>

        <div class="row g-2 align-items-end mt-4">
          <div class="col-md-3">
            <label class="form-label small fw-semibold" for="supply-category">Categoría</label>
            <select id="supply-category" class="form-select" [ngModel]="category()" (ngModelChange)="category.set($event)">
              <option value="">Todas las categorías</option>
              @for (item of categories; track item.value) { <option [value]="item.value">{{ item.label }}</option> }
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small fw-semibold" for="supply-status">Estado</label>
            <select id="supply-status" class="form-select" [ngModel]="status()" (ngModelChange)="status.set($event)">
              <option value="">Todos los estados</option>
              <option value="available">Disponible</option>
              <option value="limited">Limitado</option>
              <option value="unavailable">No disponible</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold" for="supply-search">Buscar</label>
            <input id="supply-search" class="form-control" placeholder="Nombre, lote o centro" [ngModel]="query()" (ngModelChange)="query.set($event)" />
          </div>
          <div class="col-md-2 d-grid">
            <button type="button" class="btn btn-coro" (click)="load()" [disabled]="loading()">{{ loading() ? 'Cargando…' : 'Actualizar' }}</button>
          </div>
        </div>
      </div>
    </section>

    @if (error()) {
      <div class="alert alert-warning" role="status">No se pudo cargar el inventario. Confirma existencias con el centro de salud.</div>
    }

    <div class="row g-4">
      <div class="col-lg-7">
        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-0">
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr><th>Insumo</th><th>Centro</th><th>Cantidad</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  @for (supply of supplies(); track supply._id) {
                    <tr>
                      <td>
                        <div class="fw-semibold">{{ supply.name }}</div>
                        <div class="small text-secondary">{{ categoryLabel(supply.category) }} · Lote {{ supply.lot || '—' }}</div>
                        <div class="small text-secondary">Vence: {{ formatDate(supply.expiresAt) }}</div>
                      </td>
                      <td class="small">{{ supply.facilityName }}</td>
                      <td class="text-nowrap">{{ supply.quantity }} {{ supply.unit }}</td>
                      <td><span class="badge" [class]="statusClass(supply.status)">{{ statusLabel(supply.status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (!supplies().length && !loading()) {
              <p class="empty-state m-3">No hay insumos que coincidan con los filtros.</p>
            }
          </div>
        </section>
      </div>

      <div class="col-lg-5">
        <section class="card border-0 shadow-sm rounded-4">
          <div class="card-body p-4">
            <span class="eyebrow">TRAZABILIDAD QR</span>
            <h2 class="h5 fw-bold">Verificar un insumo o vacuna</h2>
            <p class="small text-secondary">Escanea el QR del comprobante o escribe el código impreso. La verificación muestra lote, centro y último estado registrado.</p>
            <label class="form-label small fw-semibold" for="qr-code">Código de trazabilidad</label>
            <div class="input-group">
              <input id="qr-code" class="form-control" placeholder="CORO-...-2026" [ngModel]="verifyCode()" (ngModelChange)="verifyCode.set($event)" />
              <button type="button" class="btn btn-outline-coro" (click)="verify()" [disabled]="!verifyCode().trim()">Verificar</button>
            </div>

            @if (verifyError()) {
              <div class="alert alert-warning mt-3 mb-0" role="status">{{ verifyError() }}</div>
            }

            @if (verifyResult(); as result) {
              <div class="verify-result mt-3">
                <div class="d-flex gap-3 align-items-start">
                  <img [src]="qrUrl()" alt="Código QR del insumo verificado" class="qr-image" />
                  <div class="small">
                    <div class="fw-bold">{{ result.name }}</div>
                    <div class="text-secondary">{{ result.facilityName }}</div>
                    <div class="mt-2"><strong>Lote:</strong> {{ result.lot || '—' }}</div>
                    <div><strong>Vence:</strong> {{ formatDate(result.expiresAt) }}</div>
                    <div><strong>Cantidad:</strong> {{ result.quantity }} {{ result.unit }}</div>
                    <div class="mt-2"><span class="badge" [class]="statusClass(result.status)">{{ statusLabel(result.status) }}</span></div>
                    <div class="mt-2 text-secondary">{{ result.traceCode }}</div>
                  </div>
                </div>
                <a class="btn btn-sm btn-outline-coro mt-3" [href]="qrUrl()" target="_blank" rel="noreferrer">Abrir QR</a>
              </div>
            }
          </div>
        </section>

        <section class="card border-0 shadow-sm rounded-4 mt-4">
          <div class="card-body p-4">
            <span class="eyebrow">NOTA IMPORTANTE</span>
            <h2 class="h5 fw-bold">Inventario y seguridad</h2>
            <p class="small text-secondary mb-0">La información de inventario es un registro institucional de referencia. No constituye una receta, indicación de dosis ni confirmación de disponibilidad. Para atención individual acude al centro de salud.</p>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class SuppliesComponent {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly supplies = signal<Supply[]>([]);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly category = signal('');
  readonly status = signal('');
  readonly query = signal('');
  readonly verifyCode = signal('');
  readonly verifyResult = signal<SupplyVerification | null>(null);
  readonly verifyError = signal('');
  readonly qrUrl = signal('');
  readonly categories = [
    { value: 'vacuna', label: 'Vacunas' },
    { value: 'suero', label: 'Sueros de rehidratación' },
    { value: 'nebulizacion', label: 'Nebulización' },
    { value: 'toxoide', label: 'Toxoide tetánico' },
    { value: 'medicamento_basico', label: 'Insumos básicos' },
  ];

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(false);
    this.api.supplies({
      category: this.category() || undefined,
      status: this.status() || undefined,
      q: this.query().trim() || undefined,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: items => {
        this.supplies.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  verify() {
    const code = this.verifyCode().trim();
    if (!code) return;
    this.verifyResult.set(null);
    this.verifyError.set('');
    this.api.verifyQr(code).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: result => {
        this.verifyResult.set(result);
        this.qrUrl.set(this.api.qrUrl(result.traceCode));
      },
      error: () => this.verifyError.set('Código no verificado. Confirma el código con el establecimiento de salud.'),
    });
  }

  categoryLabel(category: string): string {
    return ({ vacuna: 'Vacuna', suero: 'Suero', nebulizacion: 'Nebulización', toxoide: 'Toxoide', medicamento_basico: 'Insumo básico' } as Record<string, string>)[category] ?? category;
  }

  statusLabel(status: string): string {
    return ({ available: 'Disponible', limited: 'Limitado', unavailable: 'No disponible', unknown: 'Sin confirmar' } as Record<string, string>)[status] ?? 'Sin confirmar';
  }

  statusClass(status: string): string {
    return ({ available: 'badge-soft-green', limited: 'badge-soft-amber', unavailable: 'badge-soft-red', unknown: 'badge-soft-blue' } as Record<string, string>)[status] ?? 'badge-soft-blue';
  }

  formatDate(value?: string): string {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}
