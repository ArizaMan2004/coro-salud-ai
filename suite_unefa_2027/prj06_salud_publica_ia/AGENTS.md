# AGENTS.md — Proyecto 06: Coro Salud Pública IA

Proyecto: **prj06_salud_publica_ia** (`coro_salud_ia`)
Grupo: Coro Salud Pública IA · UNEFA · Inteligencia Artificial, semestre 2-2026.

Este archivo complementa la guía maestra del workspace (`../../AGENTS.md`).

## Reglas del proyecto

1. **Seguridad clínica primero.** Ninguna respuesta puede diagnosticar, recetar medicamentos ni indicar dosis. Toda orientación incluye descargo ético y derivación a un centro asistencial. Las banderas rojas se evalúan **antes** de cualquier modelo, RAG o escritura en base de datos.
2. **Privacidad.** El texto de los reportes comunitarios no se persiste: solo el vector y la ubicación, con TTL de 7 días.
3. **Radar.** Alerta solo si hay ≥ 5 reportes, similitud ≥ 0,82, radio ≤ 500 m y ventana ≤ 24 h.
4. **Stack oficial.** Backend Node.js 26 ESM + Express 5 + MongoDB/Mongoose + Zod; frontend Angular Standalone + Signals + Bootstrap 5.3; móvil Kotlin MVVM + Retrofit.
5. **Skills obligatorias.** Antes de codificar, leer la skill correspondiente en `skills/` y el contexto en `context/`.
6. **Memoria.** Registrar decisiones en `memory/architecture_decisions.md` y errores/parches en `memory/error_solutions.md`.

## Estructura

```text
prj06_salud_publica_ia/
├── .opencode/         # configuración del agente para este proyecto
├── AGENTS.md
├── MEMORY.md
├── context/           # contexto de negocio, reglas y contratos de API
├── skills/            # guías metodológicas
├── memory/            # memoria persistente
├── infra-docs/        # diagramas, imágenes y documentación teórica
├── backend/           # API Express 5 ESM + Zod (api/, bin/, ...), server y public
├── frontend/          # Angular Standalone + Signals
└── movil/             # Android Kotlin MVVM
```

## Comandos

```powershell
# Backend
npm --prefix backend test
npm --prefix backend run seed
npm --prefix backend run dev:memory   # sin MongoDB instalado

# Frontend (compila hacia backend/public)
npm --prefix frontend run build

# Todo el stack
backend/server/scripts/dev-stack.cmd
backend/server/scripts/start-stack.cmd
```
