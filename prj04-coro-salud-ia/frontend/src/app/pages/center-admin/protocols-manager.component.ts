import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, humanError } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import type { ProtocolCategory, ProtocolDocument } from '../../core/api.models';
import { PROTOCOL_CATEGORY_LABEL, entries, formatDateTime } from '../../core/labels';

/** Carga y retiro de protocolos de atención primaria para el RAG. */
@Component({
  selector: 'coro-protocols-manager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row g-3">
      <div class="col-lg-5">
        <h2 class="h5 fw-bold">Indexar protocolo</h2>
        <p class="small text-secondary">Pega el texto del protocolo oficial. Se divide en fragmentos y queda disponible para el orientador. No incluyas dosis de medicamentos.</p>
        <form (ngSubmit)="create()">
          <label class="form-label small fw-semibold" for="p-title">Título</label>
          <input id="p-title" name="title" class="form-control form-control-sm mb-2" maxlength="200" [ngModel]="title()" (ngModelChange)="title.set($event)" />
          <label class="form-label small fw-semibold" for="p-source">Fuente oficial</label>
          <input id="p-source" name="source" class="form-control form-control-sm mb-2" maxlength="120" placeholder="Ej.: MPPS, 2025" [ngModel]="source()" (ngModelChange)="source.set($event)" />
          <label class="form-label small fw-semibold" for="p-cat">Categoría</label>
          <select id="p-cat" name="category" class="form-select form-select-sm mb-2" [ngModel]="category()" (ngModelChange)="category.set($event)">
            @for (c of categories; track c[0]) { <option [value]="c[0]">{{ c[1] }}</option> }
          </select>
          <label class="form-label small fw-semibold" for="p-text">Texto ({{ text().length }} caracteres, mínimo 100)</label>
          <textarea id="p-text" name="text" class="form-control form-control-sm" rows="8" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>
          <button type="submit" class="btn btn-coro btn-sm mt-2" [disabled]="saving() || !title().trim() || !source().trim() || text().trim().length < 100">
            {{ saving() ? 'Indexando…' : 'Indexar protocolo' }}
          </button>
        </form>
      </div>
      <div class="col-lg-7">
        <h2 class="h5 fw-bold">Protocolos indexados ({{ docs().length }})</h2>
        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead><tr><th>Título</th><th>Categoría</th><th>Fragmentos</th><th></th></tr></thead>
            <tbody>
              @for (d of docs(); track d.id) {
                <tr>
                  <td class="small"><strong>{{ d.title }}</strong><span class="d-block text-secondary">{{ d.source }}@if (d.isDemo) { · demo }</span></td>
                  <td class="small">{{ categoryLabel[d.category] }}</td>
                  <td class="small">{{ d.chunkCount }}</td>
                  <td><button type="button" class="btn btn-sm btn-link text-coro-red" (click)="retire(d)">Retirar</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ProtocolsManagerComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly docs = signal<ProtocolDocument[]>([]);
  protected readonly title = signal('');
  protected readonly source = signal('');
  protected readonly category = signal<ProtocolCategory>('TRIAJE');
  protected readonly text = signal('');
  protected readonly saving = signal(false);

  protected readonly categories = entries(PROTOCOL_CATEGORY_LABEL);
  protected readonly categoryLabel = PROTOCOL_CATEGORY_LABEL;
  protected readonly when = formatDateTime;

  constructor() {
    this.load();
  }

  protected create(): void {
    this.saving.set(true);
    this.api
      .createProtocol({ title: this.title().trim(), source: this.source().trim(), category: this.category(), text: this.text().trim() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (doc) => {
          this.saving.set(false);
          this.toast.success('Protocolo indexado', `${doc.chunkCount} fragmento(s) disponibles para el orientador.`);
          this.title.set('');
          this.source.set('');
          this.text.set('');
          this.load();
        },
        error: (err) => {
          this.saving.set(false);
          const e = humanError(err);
          this.toast.error(e.message, e.details?.join(' · ') ?? e.suggestion);
        },
      });
  }

  protected retire(d: ProtocolDocument): void {
    if (!confirm(`¿Retirar "${d.title}" del orientador? Se conserva para auditoría.`)) return;
    this.api
      .retireProtocol(d.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Protocolo retirado');
          this.load();
        },
        error: (err) => this.toast.error(humanError(err).message),
      });
  }

  private load(): void {
    this.api
      .protocols()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (d) => this.docs.set(d), error: (err) => this.toast.error(humanError(err).message) });
  }
}
