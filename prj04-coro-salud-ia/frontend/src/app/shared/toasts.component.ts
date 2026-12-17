import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'coro-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (t of toasts.toasts(); track t.id) {
        <div class="coro-toast" [class]="'coro-toast coro-toast-' + t.kind" [attr.role]="t.kind === 'error' || t.kind === 'alert' ? 'alert' : 'status'">
          <div class="flex-grow-1">
            <strong>{{ t.title }}</strong>
            @if (t.message) { <div class="small mt-1">{{ t.message }}</div> }
          </div>
          <button type="button" class="btn-close btn-sm" aria-label="Cerrar aviso" (click)="toasts.dismiss(t.id)"></button>
        </div>
      }
    </div>
  `,
})
export class ToastsComponent {
  protected readonly toasts = inject(ToastService);
}
