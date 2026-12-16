import { Component, signal } from '@angular/core';
import { OrientationComponent } from './components/orientation/orientation.component';
import { FacilitiesComponent } from './components/facilities/facilities.component';
import { SuppliesComponent } from './components/supplies/supplies.component';
import { RadarComponent } from './components/radar/radar.component';
import { ManagementComponent } from './components/management/management.component';

type View = 'orientador' | 'centros' | 'insumos' | 'radar' | 'gestion';

@Component({
  selector: 'coro-app',
  standalone: true,
  imports: [OrientationComponent, FacilitiesComponent, SuppliesComponent, RadarComponent, ManagementComponent],
  template: `
    <div class="app-shell min-vh-100">
      <div class="emergency-strip">
        <div class="container py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span><strong>Emergencia:</strong> 911 / 171 · Hospital Universitario Dr. Alfredo Van Grieken</span>
          <span class="small">Orientación preventiva · No diagnóstico ni recetas</span>
        </div>
      </div>

      <header class="app-header sticky-top">
        <div class="container py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <a class="brand" href="#inicio" aria-label="Coro Salud Pública, inicio" (click)="select('orientador')">
            <span class="brand-mark" aria-hidden="true">+</span>
            <span>
              <strong>Coro Salud Pública IA</strong>
              <small>Municipio Miranda · Falcón</small>
            </span>
          </a>
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="badge rounded-pill badge-soft-green"><span class="status-dot"></span> Orientación comunitaria</span>
            <span class="badge rounded-pill badge-soft-blue d-none d-md-inline">MongoDB · Radar Socket.IO</span>
          </div>
        </div>
        <nav class="container pb-2" aria-label="Secciones principales">
          <ul class="nav nav-pills section-nav gap-1">
            @for (item of tabs; track item.id) {
              <li class="nav-item">
                <button type="button" class="nav-link" [class.active]="view() === item.id" (click)="select(item.id)">
                  {{ item.label }}
                </button>
              </li>
            }
          </ul>
        </nav>
      </header>

      <main class="container py-4" id="inicio">
        @switch (view()) {
          @case ('orientador') { <app-orientation /> }
          @case ('centros') { <app-facilities /> }
          @case ('insumos') { <app-supplies /> }
          @case ('radar') { <app-radar /> }
          @case ('gestion') { <app-management /> }
        }
      </main>

      <footer class="app-footer">
        <div class="container py-4 d-flex flex-wrap justify-content-between gap-2">
          <span>Municipio Miranda · Estado Falcón · Eje Coro-La Vela</span>
          <span>Orientación preventiva, no servicio de emergencia. Llama al 911 o al 171.</span>
        </div>
      </footer>
    </div>
  `,
})
export class AppComponent {
  readonly tabs: Array<{ id: View; label: string }> = [
    { id: 'orientador', label: 'Orientador' },
    { id: 'centros', label: 'Centros y guardias' },
    { id: 'insumos', label: 'Insumos y vacunas' },
    { id: 'radar', label: 'Radar en vivo' },
    { id: 'gestion', label: 'Gestión' },
  ];
  readonly view = signal<View>('orientador');

  select(view: View) {
    this.view.set(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
