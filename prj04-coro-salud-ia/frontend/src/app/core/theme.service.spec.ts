import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeService } from './theme.service';

/** Node 26 trae su propio `localStorage` global (sin archivo queda indefinido): se usa uno en memoria. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

describe('ThemeService: modo oscuro por defecto', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    delete document.documentElement.dataset['theme'];
    delete document.documentElement.dataset['bsTheme'];
    TestBed.resetTestingModule();
  });

  it('arranca en modo oscuro y lo aplica a la página y a Bootstrap', () => {
    const theme = TestBed.inject(ThemeService);
    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');
  });

  it('cambia a claro y recuerda la elección', () => {
    const theme = TestBed.inject(ThemeService);
    theme.toggle();
    expect(theme.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(localStorage.getItem('coro-theme')).toBe('light');
  });

  it('respeta la preferencia guardada', () => {
    localStorage.setItem('coro-theme', 'light');
    expect(TestBed.inject(ThemeService).theme()).toBe('light');
  });
});
