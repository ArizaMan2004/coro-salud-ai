import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { RealtimeService } from './core/realtime.service';
import { ToastService } from './core/toast.service';
import { ThemeService } from './core/theme.service';
import { PARISH_LABEL, SYMPTOM_PLURAL } from './core/labels';
import { ToastsComponent } from './shared/toasts.component';

@Component({
  selector: 'coro-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastsComponent],
  template: `
    <a class="skip-link" href="#contenido">Saltar al contenido</a>
    <div class="app-shell min-vh-100 d-flex flex-column">
      <div class="emergency-strip">
        <div class="container py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span><strong>Emergencia:</strong> 911 y 171 · Hospital Universitario Dr. Alfredo Van Grieken</span>
          <span class="small">Orientación preventiva · No diagnóstico ni recetas</span>
        </div>
      </div>

      <header class="app-header sticky-top">
        <div class="container py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <a class="brand" routerLink="/orientador" aria-label="Coro Salud Pública IA, inicio">
            <span class="brand-mark" aria-hidden="true">+</span>
            <span>
              <strong>Coro Salud Pública IA</strong>
              <small>Municipio Miranda y eje Coro – La Vela · Falcón</small>
            </span>
          </a>
          <div class="d-flex align-items-center gap-2">
            <button
              type="button"
              class="theme-toggle"
              (click)="theme.toggle()"
              [attr.aria-label]="theme.theme() === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              [attr.aria-pressed]="theme.theme() === 'dark'"
            >
              {{ theme.theme() === 'dark' ? '☀ Modo claro' : '☾ Modo oscuro' }}
            </button>
            <span class="badge rounded-pill" [class]="realtime.connection() === 'connected' ? 'badge-soft-green' : 'badge-soft-amber'">
              <span class="status-dot" [class.status-dot-off]="realtime.connection() !== 'connected'"></span>
              {{ realtime.connection() === 'connected' ? 'Datos en vivo' : 'Sin conexión en vivo' }}
            </span>
            @if (auth.user(); as u) {
              <a class="badge rounded-pill badge-soft-blue text-decoration-none" routerLink="/gestion">{{ u.fullName }}</a>
            }
          </div>
        </div>
        <nav class="container pb-2" aria-label="Secciones principales">
          <ul class="nav nav-pills section-nav gap-1">
            @for (item of nav; track item.path) {
              <li class="nav-item">
                <a class="nav-link" [routerLink]="item.path" routerLinkActive="active" ariaCurrentWhenActive="page">{{ item.label }}</a>
              </li>
            }
          </ul>
        </nav>
      </header>

      @if (realtime.latestAlert(); as a) {
        <div class="live-alert" role="alert">
          <div class="container py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span>
              <strong>Nueva alerta preventiva:</strong> cuadros {{ symptom[a.symptomCategory] }} en {{ parish[a.parish] }} ({{ a.reportCount }} reportes).
            </span>
            <span class="d-flex gap-2">
              <a class="btn btn-sm btn-alert-solid" routerLink="/radar" (click)="realtime.dismissLatestAlert()">Ver radar</a>
              <button type="button" class="btn btn-sm btn-alert-ghost" (click)="realtime.dismissLatestAlert()">Cerrar</button>
            </span>
          </div>
        </div>
      }

      <main class="container py-4 flex-grow-1" id="contenido" tabindex="-1">
        <router-outlet />
      </main>

      <footer class="app-footer">
        <div class="container py-4 d-flex flex-wrap justify-content-between gap-2">
          <span>UNEFA Núcleo Falcón · Inteligencia Artificial · Proyecto Coro Salud Pública IA</span>
          <span>Orientación preventiva, no un servicio de emergencia. Llama al 911 o al 171.</span>
        </div>
      </footer>
    </div>
    <coro-toasts />
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly realtime = inject(RealtimeService);
  protected readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);
  protected readonly symptom = SYMPTOM_PLURAL;
  protected readonly parish = PARISH_LABEL;

  protected readonly nav = [
    { path: '/orientador', label: 'Orientador' },
    { path: '/mapa', label: 'Mapa y guardias' },
    { path: '/insumos', label: 'Insumos y vacunas' },
    { path: '/radar', label: 'Radar epidemiológico' },
    { path: '/gestion', label: 'Consola de centros' },
  ];

  constructor() {
    let first = true;
    effect(() => {
      const state = this.realtime.connection();
      if (first) {
        first = false;
        return;
      }
      if (state === 'disconnected') this.toast.show('info', 'Se perdió la conexión en vivo', 'Seguimos intentando reconectar.', 5000);
    });
  }
}
