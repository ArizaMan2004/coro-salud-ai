import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import { LocationService } from '../../core/location.service';
import { RealtimeService } from '../../core/realtime.service';
import type { AvailabilityResponse, Supply, SupplyCategory } from '../../core/api.models';
import { STOCK_BADGE, STOCK_LABEL, SUPPLY_CATEGORY_LABEL, entries, formatDistance, timeAgo } from '../../core/labels';
import { LocationBarComponent } from '../../shared/location-bar.component';

/** Pantalla 3 — Buscador de Insumos y Vacunas (SupplyAvailabilityView). */
@Component({
  selector: 'coro-supply-availability',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, LocationBarComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
      <div>
        <span class="eyebrow">Insumos y vacunas</span>
        <h1 class="h4 fw-bold mb-0">¿Dónde hay lo que necesitas?</h1>
        <p class="small text-secondary mb-0">Existencias reportadas por cada centro. Se actualiza en vivo cuando un centro cambia su inventario.</p>
      </div>
      <coro-location-bar [withMap]="false" />
    </div>

    <div class="row g-3">
      <aside class="col-lg-4">
        <section class="card border-0 rounded-4">
          <div class="card-body p-3">
            <form (ngSubmit)="searchText()" role="search">
              <label for="q" class="form-label small fw-semibold">Buscar insumo</label>
              <div class="input-group">
                <input id="q" name="q" class="form-control" placeholder="Ej.: toxoide, insulina, nebulización" [ngModel]="query()" (ngModelChange)="query.set($event)" />
                <button class="btn btn-coro" type="submit" [disabled]="query().trim().length < 2">Buscar</button>
              </div>
            </form>
            <div class="form-check form-switch mt-2">
              <input class="form-check-input" type="checkbox" role="switch" id="out" [ngModel]="includeOut()" (ngModelChange)="includeOut.set($event)" />
              <label class="form-check-label small" for="out">Mostrar también centros sin existencia</label>
            </div>

            <h2 class="h6 fw-bold mt-3">Catálogo de la red</h2>
            @for (group of catalogByCategory(); track group.category) {
              <div class="mb-2">
                <div class="small text-secondary fw-semibold">{{ categoryLabel[group.category] }}</div>
                <div class="d-flex flex-wrap gap-1 mt-1">
                  @for (s of group.items; track s.id) {
                    <button type="button" class="btn btn-sm btn-suggestion" [class.active]="selectedSupply() === s.id" (click)="pick(s)">{{ s.name }}</button>
                  }
                </div>
              </div>
            } @empty {
              <p class="small text-secondary mb-0">Cargando catálogo…</p>
            }
          </div>
        </section>
      </aside>

      <div class="col-lg-8">
        <section class="card border-0 rounded-4">
          <div class="card-body p-3">
            @if (liveNotice()) {
              <div class="alert alert-info small py-2" role="status">Un centro actualizó su inventario; los resultados se refrescaron.</div>
            }
            @if (error(); as e) {
              <div class="alert alert-warning small" role="alert">{{ e }}</div>
            }
            @if (loading()) {
              <p class="small text-secondary mb-0" role="status">Buscando existencias…</p>
            } @else if (!result()) {
              <div class="empty-state">Elige un insumo del catálogo o escribe su nombre para ver en qué centros hay existencia.</div>
            } @else if (result(); as r) {
              @if (r.supplies.length === 0) {
                <div class="empty-state">No encontramos ese insumo en el catálogo de la red ambulatoria.</div>
              } @else if (r.results.length === 0) {
                <div class="empty-state">Por ahora ningún centro reporta existencia de {{ supplyNames(r) }}.</div>
              } @else {
                <div class="small text-secondary mb-2">{{ r.results.length }} resultados para {{ supplyNames(r) }}</div>
                @if (needsPrescription(r)) {
                  <div class="ethical-note mb-2">Algunos de estos insumos se entregan solo con orden médica.</div>
                }
                <div class="table-responsive">
                  <table class="table align-middle mb-0">
                    <thead>
                      <tr><th>Insumo</th><th>Centro</th><th>Estado</th><th class="text-end">Distancia</th></tr>
                    </thead>
                    <tbody>
                      @for (row of r.results; track row.center.id + row.supply.id) {
                        <tr>
                          <td>
                            <strong class="small">{{ row.supply.name }}</strong>
                            @if (row.supply.requiresPrescription) { <span class="d-block small text-secondary">Requiere orden médica</span> }
                          </td>
                          <td>
                            <a class="small fw-semibold" [routerLink]="['/mapa']" [queryParams]="{ centro: row.center.id }">{{ row.center.name }}</a>
                            <span class="d-block small text-secondary">{{ row.center.openNow ? 'Abierto ahora' : 'Cerrado ahora' }} · reportado {{ ago(row.reportedAt) }}</span>
                          </td>
                          <td><span class="badge" [class]="stockBadge[row.stockState]">{{ stockLabel[row.stockState] }}</span></td>
                          <td class="text-end small text-nowrap">{{ distance(row.center.distanceMeters) || '—' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class SupplyAvailabilityPage {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(RealtimeService);
  protected readonly loc = inject(LocationService);

  protected readonly catalog = signal<Supply[]>([]);
  protected readonly query = signal('');
  protected readonly selectedSupply = signal<string | null>(null);
  private readonly activeQuery = signal<{ q?: string; supplyId?: string } | null>(null);
  protected readonly includeOut = signal(false);
  protected readonly result = signal<AvailabilityResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly liveNotice = signal(false);

  protected readonly categoryLabel = SUPPLY_CATEGORY_LABEL;
  protected readonly stockLabel = STOCK_LABEL;
  protected readonly stockBadge = STOCK_BADGE;
  protected readonly distance = formatDistance;
  protected readonly ago = timeAgo;

  protected readonly catalogByCategory = computed(() =>
    entries(SUPPLY_CATEGORY_LABEL)
      .map(([category]) => ({ category: category as SupplyCategory, items: this.catalog().filter((s) => s.category === category) }))
      .filter((g) => g.items.length > 0),
  );

  constructor() {
    this.api
      .supplies()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.catalog.set(list), error: (err) => this.error.set(humanError(err).message) });

    effect(() => {
      const q = this.activeQuery();
      const includeOutOfStock = this.includeOut();
      const location = this.loc.location();
      if (q) untracked(() => this.run({ ...q, includeOutOfStock, ...(location ?? {}) }));
    });

    this.realtime.supplyUpdated$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const q = this.activeQuery();
      if (!q) return;
      this.run({ ...q, includeOutOfStock: this.includeOut(), ...(this.loc.location() ?? {}) });
      this.liveNotice.set(true);
      setTimeout(() => this.liveNotice.set(false), 5000);
    });
  }

  protected searchText(): void {
    const q = this.query().trim();
    if (q.length < 2) return;
    this.selectedSupply.set(null);
    this.activeQuery.set({ q });
  }

  protected pick(s: Supply): void {
    this.query.set(s.name);
    this.selectedSupply.set(s.id);
    this.activeQuery.set({ supplyId: s.id });
  }

  protected supplyNames = (r: AvailabilityResponse) => r.supplies.map((s) => s.name).join(', ');
  protected needsPrescription = (r: AvailabilityResponse) => r.results.some((x) => x.supply.requiresPrescription);

  private run(filters: Record<string, unknown>): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .availability({ ...filters, maxDistance: 30000, limit: 30 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.result.set(r);
          this.loading.set(false);
        },
        error: (err) => {
          const e = humanError(err);
          this.error.set(e.details?.join(' · ') ?? e.message);
          this.loading.set(false);
        },
      });
  }
}
