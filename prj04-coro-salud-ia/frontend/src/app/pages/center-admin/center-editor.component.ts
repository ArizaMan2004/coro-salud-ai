import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { DeliveriesComponent } from './deliveries.component';
import { ApiService, humanError } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import type { AmbulatoryDetail, GuardInput, GuardState, Specialty, Supply } from '../../core/api.models';
import { SPECIALTY_LABEL, STOCK_BADGE, STOCK_LABEL, entries, isoToVetInput as toLocalInput, timeAgo, vetInputToIso } from '../../core/labels';

interface GuardRow {
  key: number;
  specialty: Specialty;
  start: string; // datetime-local
  end: string;
  guardState: GuardState;
  notes: string;
}

interface StockRow {
  supply: Supply;
  quantity: number;
  threshold: number;
  original: { quantity: number | null; threshold: number | null };
}

/** Editor de guardias e inventario de un centro (Pantalla 5). */
@Component({
  selector: 'coro-center-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DeliveriesComponent],
  template: `
    @if (loading()) {
      <p class="small text-secondary" role="status">Cargando datos del centro…</p>
    } @else if (center(); as c) {
      <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
        <div>
          <h2 class="h5 fw-bold mb-0">{{ c.name }}</h2>
          <span class="small text-secondary">Última actualización {{ ago(c.lastReportedAt) }}</span>
        </div>
        <span class="badge align-self-start" [class]="c.openNow ? 'badge-soft-green' : 'badge-soft-red'">{{ c.openNow ? 'Abierto ahora' : 'Cerrado ahora' }}</span>
      </div>

      <section class="mb-4">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h3 class="h6 fw-bold mb-0">Guardias</h3>
          <button type="button" class="btn btn-sm btn-outline-coro" (click)="addGuard()">+ Agregar guardia</button>
        </div>
        @if (guardRows().length === 0) {
          <div class="empty-state">Sin guardias programadas. Agrega una para que el orientador pueda recomendar este centro.</div>
        } @else {
          <div class="table-responsive">
            <table class="table table-sm align-middle">
              <thead><tr><th>Especialidad</th><th>Inicio (hora VE)</th><th>Fin</th><th>Estado</th><th>Nota</th><th></th></tr></thead>
              <tbody>
                @for (g of guardRows(); track g.key) {
                  <tr>
                    <td>
                      <select class="form-select form-select-sm" [attr.aria-label]="'Especialidad de la guardia ' + ($index + 1)" [ngModel]="g.specialty" (ngModelChange)="patchGuard(g.key, { specialty: $event })">
                        @for (s of specialties; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
                      </select>
                    </td>
                    <td><input type="datetime-local" class="form-control form-control-sm" aria-label="Inicio" [ngModel]="g.start" (ngModelChange)="patchGuard(g.key, { start: $event })" /></td>
                    <td><input type="datetime-local" class="form-control form-control-sm" aria-label="Fin" [ngModel]="g.end" (ngModelChange)="patchGuard(g.key, { end: $event })" /></td>
                    <td>
                      <select class="form-select form-select-sm" aria-label="Estado" [ngModel]="g.guardState" (ngModelChange)="patchGuard(g.key, { guardState: $event })">
                        <option value="ACTIVA">Activa</option>
                        <option value="PROGRAMADA">Programada</option>
                        <option value="SUSPENDIDA">Suspendida</option>
                      </select>
                    </td>
                    <td><input class="form-control form-control-sm" maxlength="200" aria-label="Nota" [ngModel]="g.notes" (ngModelChange)="patchGuard(g.key, { notes: $event })" /></td>
                    <td><button type="button" class="btn btn-sm btn-link text-coro-red" [attr.aria-label]="'Quitar guardia ' + ($index + 1)" (click)="removeGuard(g.key)">Quitar</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @if (guardProblem(); as p) { <div class="small text-coro-red mb-2" role="alert">{{ p }}</div> }
        <button type="button" class="btn btn-coro btn-sm" [disabled]="savingGuards() || !!guardProblem()" (click)="saveGuards()">
          {{ savingGuards() ? 'Guardando…' : 'Guardar guardias' }}
        </button>
      </section>

      <section>
        <h3 class="h6 fw-bold">Inventario</h3>
        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead><tr><th>Insumo</th><th>Estado actual</th><th style="width:8rem">Cantidad</th><th style="width:8rem">Alerta si ≤</th></tr></thead>
            <tbody>
              @for (s of stockRows(); track s.supply.id) {
                <tr>
                  <td class="small"><strong>{{ s.supply.name }}</strong></td>
                  <td>
                    @if (statusOf(s.supply.id); as st) { <span class="badge" [class]="stockBadge[st]">{{ stockLabel[st] }}</span> }
                    @else { <span class="small text-secondary">Sin reporte</span> }
                  </td>
                  <td><input type="number" min="0" class="form-control form-control-sm" [attr.aria-label]="'Cantidad de ' + s.supply.name" [ngModel]="s.quantity" (ngModelChange)="patchStock(s.supply.id, { quantity: +$event })" /></td>
                  <td><input type="number" min="0" class="form-control form-control-sm" [attr.aria-label]="'Umbral de ' + s.supply.name" [ngModel]="s.threshold" (ngModelChange)="patchStock(s.supply.id, { threshold: +$event })" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <button type="button" class="btn btn-coro btn-sm" [disabled]="savingStock() || changedStock().length === 0" (click)="saveStock()">
          {{ savingStock() ? 'Guardando…' : 'Guardar inventario (' + changedStock().length + ' cambios)' }}
        </button>
      </section>

      <section class="mt-4">
        <coro-deliveries [ambulatoryId]="ambulatoryId()" [stock]="c.stock" (stockChanged)="reloadStock()" />
      </section>
    } @else if (error(); as e) {
      <div class="alert alert-warning small" role="alert">{{ e }}</div>
    }
  `,
})
export class CenterEditorComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ambulatoryId = input.required<string>();

  protected readonly center = signal<AmbulatoryDetail | null>(null);
  protected readonly guardRows = signal<GuardRow[]>([]);
  protected readonly stockRows = signal<StockRow[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly savingGuards = signal(false);
  protected readonly savingStock = signal(false);

  protected readonly specialties = entries(SPECIALTY_LABEL);
  protected readonly stockLabel = STOCK_LABEL;
  protected readonly stockBadge = STOCK_BADGE;
  protected readonly ago = timeAgo;
  private nextKey = 1;

  protected readonly guardProblem = computed(() => {
    for (const [i, g] of this.guardRows().entries()) {
      if (!g.start || !g.end) return `La guardia ${i + 1} necesita inicio y fin.`;
      const ms = new Date(vetInputToIso(g.end)).getTime() - new Date(vetInputToIso(g.start)).getTime();
      if (ms <= 0) return `La guardia ${i + 1} debe terminar después de empezar.`;
      if (ms > 72 * 3600 * 1000) return `La guardia ${i + 1} no puede durar más de 72 horas.`;
    }
    return null;
  });

  protected readonly changedStock = computed(() =>
    this.stockRows().filter((r) => r.quantity !== r.original.quantity || r.threshold !== r.original.threshold),
  );

  constructor() {
    effect(() => {
      const id = this.ambulatoryId();
      untracked(() => this.load(id));
    });
  }

  protected statusOf(supplyId: string) {
    return this.center()?.stock.find((s) => s.supply.id === supplyId)?.stockState ?? null;
  }

  protected addGuard(): void {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    const end = new Date(start.getTime() + 8 * 3600 * 1000);
    this.guardRows.update((rows) => [
      ...rows,
      { key: this.nextKey++, specialty: 'MEDICINA_GENERAL', start: toLocalInput(start.toISOString()), end: toLocalInput(end.toISOString()), guardState: 'ACTIVA', notes: '' },
    ]);
  }

  protected patchGuard(key: number, patch: Partial<GuardRow>): void {
    this.guardRows.update((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  protected removeGuard(key: number): void {
    this.guardRows.update((rows) => rows.filter((r) => r.key !== key));
  }

  protected patchStock(supplyId: string, patch: Partial<Pick<StockRow, 'quantity' | 'threshold'>>): void {
    this.stockRows.update((rows) => rows.map((r) => (r.supply.id === supplyId ? { ...r, ...patch } : r)));
  }

  protected saveGuards(): void {
    const guards: GuardInput[] = this.guardRows().map((g) => ({
      specialty: g.specialty,
      startsAt: vetInputToIso(g.start),
      endsAt: vetInputToIso(g.end),
      guardState: g.guardState,
      ...(g.notes.trim() && { notes: g.notes.trim() }),
    }));
    this.savingGuards.set(true);
    this.api
      .replaceGuards(this.ambulatoryId(), guards)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingGuards.set(false);
          this.toast.success('Guardias actualizadas', 'El mapa y el orientador ya muestran los cambios.');
          this.load(this.ambulatoryId());
        },
        error: (err) => {
          this.savingGuards.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  protected saveStock(): void {
    const items = this.changedStock().map((r) => ({ supplyId: r.supply.id, quantity: Math.max(0, Math.floor(r.quantity || 0)), lowStockThreshold: Math.max(0, Math.floor(r.threshold || 0)) }));
    this.savingStock.set(true);
    this.api
      .updateStock(this.ambulatoryId(), items)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingStock.set(false);
          this.toast.success('Inventario actualizado', `${items.length} insumo(s) guardado(s).`);
          this.load(this.ambulatoryId());
        },
        error: (err) => {
          this.savingStock.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  /** Recarga solo el inventario (sin perder cambios de guardias sin guardar). */
  protected reloadStock(): void {
    this.api
      .ambulatory(this.ambulatoryId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (center) => {
          this.center.set(center);
          this.stockRows.update((rows) =>
            rows.map((r) => {
              const s = center.stock.find((x) => x.supply.id === r.supply.id);
              return s ? { ...r, quantity: s.quantity, original: { ...r.original, quantity: s.quantity } } : r;
            }),
          );
        },
      });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ center: this.api.ambulatory(id), catalog: this.api.supplies() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ center, catalog }) => {
          this.center.set(center);
          this.guardRows.set(
            center.guards.map((g) => ({
              key: this.nextKey++,
              specialty: g.specialty,
              start: toLocalInput(g.startsAt),
              end: toLocalInput(g.endsAt),
              guardState: g.guardState,
              notes: g.notes ?? '',
            })),
          );
          this.stockRows.set(
            catalog.map((supply) => {
              const s = center.stock.find((x) => x.supply.id === supply.id);
              return {
                supply,
                quantity: s?.quantity ?? 0,
                threshold: s?.lowStockThreshold ?? 5,
                // Un insumo sin reporte solo se guarda si la persona cambia sus valores.
                original: { quantity: s?.quantity ?? 0, threshold: s?.lowStockThreshold ?? 5 },
              };
            }),
          );
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(humanError(err).message);
          this.loading.set(false);
        },
      });
  }
}
