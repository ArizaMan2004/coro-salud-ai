import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import type { Ambulatory } from '../../core/api.models';
import { ROLE_LABEL } from '../../core/labels';
import { CenterEditorComponent } from './center-editor.component';
import { AlertsManagerComponent } from './alerts-manager.component';
import { ProtocolsManagerComponent } from './protocols-manager.component';
import { CampaignsManagerComponent } from './campaigns-manager.component';
import { NoticesManagerComponent } from './notices-manager.component';

type Tab = 'centro' | 'jornadas' | 'alertas' | 'avisos' | 'protocolos';

/** Pantalla 5 — Consola de Actualización de Centros (CenterAdminView). */
@Component({
  selector: 'coro-center-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CenterEditorComponent, AlertsManagerComponent, ProtocolsManagerComponent, CampaignsManagerComponent, NoticesManagerComponent],
  template: `
    @if (auth.user(); as u) {
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
        <div>
          <span class="eyebrow">Consola de centros</span>
          <h1 class="h4 fw-bold mb-0">Hola, {{ u.fullName }}</h1>
          <span class="small text-secondary">{{ roleLabel[u.role] }}</span>
        </div>
        <button type="button" class="btn btn-outline-coro btn-sm" (click)="logout()">Cerrar sesión</button>
      </div>

      <ul class="nav nav-pills section-nav gap-1 mb-3" role="tablist">
        @for (t of tabs(); track t.id) {
          <li class="nav-item" role="presentation">
            <button type="button" class="nav-link" role="tab" [class.active]="tab() === t.id" [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)">{{ t.label }}</button>
          </li>
        }
      </ul>

      <section class="card border-0 rounded-4">
        <div class="card-body p-3 p-lg-4">
          @switch (tab()) {
            @case ('centro') {
              @if (auth.hasRole('admin')) {
                <label for="pick" class="form-label small fw-semibold">Centro a actualizar</label>
                <select id="pick" class="form-select form-select-sm mb-3" [ngModel]="selectedCenter()" (ngModelChange)="selectedCenter.set($event)">
                  <option value="">Elige un centro…</option>
                  @for (c of centers(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
                </select>
              }
              @if (centerId(); as id) {
                <coro-center-editor [ambulatoryId]="id" />
              } @else if (!auth.hasRole('admin')) {
                <div class="empty-state">Tu usuario no tiene un centro asignado. Pide a un administrador que lo asigne.</div>
              }
            }
            @case ('jornadas') { <coro-campaigns-manager /> }
            @case ('alertas') { <coro-alerts-manager /> }
            @case ('avisos') { <coro-notices-manager /> }
            @case ('protocolos') { <coro-protocols-manager /> }
          }
        </div>
      </section>
    }
  `,
})
export class CenterAdminPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly roleLabel = ROLE_LABEL;
  protected readonly centers = signal<Ambulatory[]>([]);
  protected readonly selectedCenter = signal('');

  protected readonly tabs = computed(() => {
    const list: Array<{ id: Tab; label: string }> = [];
    if (this.auth.hasRole('coordinador_ambulatorio', 'admin')) list.push({ id: 'centro', label: 'Guardias e inventario' });
    list.push({ id: 'jornadas', label: 'Jornadas' });
    if (this.auth.hasRole('epidemiologo', 'admin')) {
      list.push({ id: 'alertas', label: 'Alertas epidemiológicas' });
      list.push({ id: 'avisos', label: 'Comités y avisos' });
      list.push({ id: 'protocolos', label: 'Protocolos (RAG)' });
    }
    return list;
  });
  protected readonly tab = signal<Tab>(this.tabs()[0]?.id ?? 'alertas');

  protected readonly centerId = computed(() =>
    this.auth.hasRole('admin') ? this.selectedCenter() || null : this.auth.user()?.ambulatoryId ?? null,
  );

  constructor() {
    if (this.auth.hasRole('admin')) {
      this.api
        .ambulatories({ limit: 100, maxDistance: 50000 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: (c) => this.centers.set(c) });
    }
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/gestion/acceso']);
  }
}
