---
name: UI/UX Design System
description: Sistema de diseño y accesibilidad de Coro Salud IA
---

# UI/UX Design System

## Paleta institucional

| Token | Valor | Uso |
| --- | --- | --- |
| Verde institucional | `#065F46` | Marca, acciones primarias |
| Teal de acento | `#0D9488` | Enlaces, acentos |
| Rojo de emergencia | `#DC2626` | Alertas y banderas rojas |
| Azul informativo | `#0284C7` | Badges informativos |
| Fondo neutro | `#F8FAFC` | Fondo general |

Los tokens viven en `frontend/src/styles.css`. No introducir colores fuera de la paleta sin registrarlo aquí.

## Principios

1. **Claridad clínica:** jerarquía visual que priorice emergencia > orientación > detalle.
2. **Accesibilidad:** contraste AA, `aria-label` en controles, `role="status"`/`aria-live` para respuestas, foco visible, navegación por teclado.
3. **Microcopy responsable:** español neutro, sin promesas diagnósticas, con descargo visible.
4. **Mobile first:** Bootstrap 5.3, grillas responsive, tablas dentro de `.table-responsive`.

## Patrones

- Tarjetas `card border-0 shadow-sm rounded-4`.
- Badges `.badge-soft-*` semánticos (`green` disponible, `amber` limitado, `red` no disponible, `blue` informativo).
- Botones: `btn-coro` (primario), `btn-outline-coro` (secundario).
- Estados vacíos con `.empty-state`; estados de carga con texto explícito.
- La app móvil usa Material 3 con la misma paleta y tipografía.
