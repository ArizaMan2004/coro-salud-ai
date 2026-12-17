# Coro Salud IA

Proyecto **04** de la suite `suite-unefa-2027` · UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153)
Grupo Coro Salud Pública IA

Plataforma de orientación preventiva, red ambulatoria, insumos y radar epidemiológico para Coro y el eje Coro – La Vela (estado Falcón).

**Todo el sistema está en [`prj04-coro-salud-ia/`](./prj04-coro-salud-ia)**: lee su [`README.md`](./prj04-coro-salud-ia/README.md) y su [`AGENTS.md`](./prj04-coro-salud-ia/AGENTS.md).

| Capa | Tecnología | Carpeta |
|---|---|---|
| Backend | Node.js 26 ESM · Express 5 · Zod · Mongoose · Socket.IO | [`backend/`](./prj04-coro-salud-ia/backend) |
| Frontend | Angular 22 (Standalone + Signals) · Bootstrap 5.3 | [`frontend/`](./prj04-coro-salud-ia/frontend) |
| Móvil | Kotlin · MVVM · Jetpack Compose · Retrofit | [`mobile/`](./prj04-coro-salud-ia/mobile) |
| Documentación | Arquitectura, contratos, Postman, manual de usuario | [`infra-docs/`](./prj04-coro-salud-ia/infra-docs) |

Puerto `18504` · base `db_prj04_coro_salud` · subdominio `coro-salud-ia.atd-latam.com`.

```bash
cd prj04-coro-salud-ia/backend
npm install
npm run dev:memory     # MongoDB en memoria con datos de demostración → http://localhost:18504
```

> Orientación preventiva: el sistema no diagnostica ni receta. Ante una emergencia, llama al 911 o al 171.
