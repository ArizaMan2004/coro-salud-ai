---
name: Frontend Angular 22 Skills
description: Convenciones Angular 22 + Signals del portal Coro Salud IA
---

Proyecto `frontend` (Angular 22 Standalone + Signals + Bootstrap 5.3, sin `zone.js`).

## Patrón

- Componentes **standalone** (por defecto en Angular 22) con `imports` explícitos; sin `NgModule`.
- `changeDetection: OnPush` en todos los componentes; estado con `signal()` / `computed()` / `effect()`.
- Entradas y salidas con `input()`, `input.required()` y `output()`; `viewChild()` para referencias al DOM.
- Inyección con `inject()`. Suscripciones con `takeUntilDestroyed(this.destroyRef)`.
- Plantillas con control flow `@if`, `@for` (siempre con `track`), `@switch`, `@empty`.
- Rutas con `loadComponent` (carga diferida) y `withComponentInputBinding()` para query params → `input()`.
- HTTP con `provideHttpClient(withFetch(), withInterceptors([...]))`.

## Estructura

```text
frontend/src/app/
├── app.ts · app.config.ts · app.routes.ts
├── core/      # api.models.ts (tipos de la API), api.service.ts (+ humanError), auth.service.ts
│              # (sesión, interceptor, guard), realtime.service.ts (Socket.IO), location.service.ts,
│              # toast.service.ts, labels.ts (enums → español, formatos)
├── shared/    # componentes reutilizables (mapa, barra de ubicación, avisos)
└── pages/     # una carpeta por vista del Documento Maestro
```

## Reglas

1. Tipar todas las respuestas HTTP con `api.models.ts`; no usar `any`.
2. Toda vista maneja **carga**, **error** (con `humanError`) y **estado vacío**.
3. Etiquetas y formatos solo desde `core/labels.ts` (no duplicar textos de enums).
4. Formularios con `FormsModule` usando `[ngModel]` + `(ngModelChange)` sobre signals.
5. Build de producción hacia `backend/public` (`angular.json` → `outputPath.base: ../backend/public`, `browser: ""`).
6. Textos en español, sin promesas diagnósticas, con descargo visible y acceso a emergencias (911 y 171).
7. Accesibilidad: `aria-live` en respuestas, `role="alert"` en errores, foco visible, enlace “Saltar al contenido”.
8. La ubicación de la persona solo se envía si ella la comparte y nunca se guarda en el navegador.
