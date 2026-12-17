import { Injectable, signal } from '@angular/core';

export type Theme = 'dark' | 'light';
const KEY = 'coro-theme';

/** Tema visual: oscuro de alto contraste por defecto; claro opcional y persistente. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(this.read());

  constructor() {
    this.apply(this.theme());
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    this.apply(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* almacenamiento no disponible: el tema dura solo esta sesión */
    }
  }

  private read(): Theme {
    try {
      return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  private apply(theme: Theme): void {
    const root = document.documentElement;
    root.dataset['theme'] = theme;
    root.dataset['bsTheme'] = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b0f14' : '#065F46');
  }
}
