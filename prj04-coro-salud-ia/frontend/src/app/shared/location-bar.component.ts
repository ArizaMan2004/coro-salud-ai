import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LocationService } from '../core/location.service';

/** Barra para compartir / quitar la ubicación (usada en varias vistas). */
@Component({
  selector: 'coro-location-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="location-bar">
      @if (loc.location(); as p) {
        <span class="badge badge-soft-blue">
          <span class="status-dot status-dot-blue"></span>
          Ubicación {{ loc.source() === 'gps' ? 'del GPS' : 'marcada en el mapa' }} ({{ p.lat.toFixed(3) }}, {{ p.lng.toFixed(3) }})
        </span>
        <button type="button" class="btn btn-link btn-sm p-0" (click)="loc.clear()">Quitar</button>
      } @else {
        <button type="button" class="btn btn-outline-coro btn-sm" (click)="loc.locate()" [disabled]="loc.locating()">
          {{ loc.locating() ? 'Buscando tu ubicación…' : '📍 Usar mi ubicación' }}
        </button>
        <span class="small text-secondary">{{ withMap() ? 'o toca el mapa para marcar tu sector.' : 'para recomendarte el centro más cercano.' }} No se guarda.</span>
      }
      @if (loc.error(); as e) {
        <div class="small text-coro-red w-100" role="status">{{ e }}</div>
      }
    </div>
  `,
})
export class LocationBarComponent {
  protected readonly loc = inject(LocationService);
  /** Si la vista tiene un mapa donde marcar la ubicación. */
  readonly withMap = input(true);
}
