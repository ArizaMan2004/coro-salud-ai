import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info' | 'alert';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

/** Avisos breves (Toast) para errores legibles y confirmaciones. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  show(kind: ToastKind, title: string, message?: string, timeoutMs = 6000): void {
    const toast: Toast = { id: this.nextId++, kind, title, message };
    this.toasts.update((list) => [...list.slice(-3), toast]);
    if (timeoutMs > 0) setTimeout(() => this.dismiss(toast.id), timeoutMs);
  }

  error(title: string, message?: string) {
    this.show('error', title, message, 9000);
  }

  success(title: string, message?: string) {
    this.show('success', title, message);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
