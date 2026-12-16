# Frontend Angular 22 Skills

Proyecto `frontend` (Angular Standalone + Signals + Bootstrap 5.3).

## Patrón

- Componentes **standalone** con `imports` explícitos; sin `NgModule`.
- Inyección con `inject()`.
- Estado con `signal()` / `computed()`; plantillas con control flow `@if`, `@for`, `@switch`.
- Suscripciones con `takeUntilDestroyed(this.destroyRef)`.
- Servicios `@Injectable({ providedIn: 'root' })` en `src/api.service.ts`.
- Modelos/interfaces compartidos exportados desde el servicio.

## Estructura

```text
frontend/src/
├── app/
│   ├── app.component.ts
│   └── components/          # orientation, facilities, supplies, radar, management
├── api.service.ts           # HTTP + Socket.IO tipados
├── main.ts                  # bootstrapApplication + provideHttpClient
└── styles.css               # tokens de diseño
```

## Reglas

1. Tipar todas las respuestas HTTP; no usar `any` en plantillas.
2. Manejar `loading`, `error` y estado vacío en cada vista.
3. No duplicar lógica: extraer etiquetas/estados a funciones reutilizables.
4. Formularios con `FormsModule` y `[ngModel]`/`ngModelChange` sobre signals.
5. Build de producción hacia `backend/public` (`angular.json` → `outputPath: ../backend/public`).
6. Textos en español y con descargos de responsabilidad cuando aplique.
