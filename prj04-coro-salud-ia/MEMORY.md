# MEMORY.md · Coro Salud IA

## Estado

- Última actualización: 2026-12-16
- Versión: 2.1.0
- Estado: backend, frontend, conector MCP y app Kotlin funcionando y probados; alineados a la estructura y políticas oficiales de `suite-unefa-2027`.
- Puerto: `18504` · Base: `db_prj04_coro_salud` · Subdominio: `coro-salud-ia.atd-latam.com` · Paquete: `ve.edu.unefa.corosaludia`

## Decisiones

- 2026-12-16: backend Express 5 ESM + Zod + Mongoose (reemplaza la API NestJS anterior).
- 2026-12-16: se adopta la estructura oficial `prj04-coro-salud-ia` (antes `prj06_salud_publica_ia`, puerto 18519): puerto y base tomados de `suite-unefa-2027/MEMORY.md`.
- 2026-12-16: `status: Boolean` + `timestamps` en los 13 modelos; los estados de negocio pasan a `guardState`, `stockState`, `campaignState`, `deliveryState`, `alertState`, `documentState`, `notificationState`.
- 2026-12-16: sin borrado físico; los TTL se reemplazan por archivo lógico diario (`cronjobs/retention.cron.js`).
- 2026-12-16: puntaje RAG híbrido con umbral oficial 0,75 ("Sin datos verificados" por debajo).
- 2026-12-16: errores `{ ok:false, message, code, suggestion?, details? }`; modo oscuro de alto contraste por defecto.

- 2026-12-17: manual de usuario (ciudadanía, app Android y consola por rol) en `infra-docs/03-manuales-usuario/src/manual-usuario.md` con capturas; PDF en `por-sistema/`.

Detalle y motivos: `memory/architecture_decisions.md`. Errores resueltos: `memory/error_solutions.md`.

## Endpoints

- `GET /api/health` → estado del servicio, puerto y base.
- `/api/auth`, `/api/users`, `/api/uploads`
- `/api/ambulatories` (centros, guardias, inventario, búsqueda de insumos)
- `/api/ai` (orientador multi-agente `POST /dispatch`, protocolos RAG)
- `/api/epidemic-alerts` (reportes anónimos, radar, alertas)
- `/api/campaigns`, `/api/committees`, `/api/notifications`, `/api/deliveries`

Contratos completos: `infra-docs/00-global/contratos-dominios/API-CONTRATOS.md`.

## Pendientes

- [ ] Despliegue en `coro-salud-ia.atd-latam.com` (PM2 + Nginx, `infra-docs/01-servidor/nginx-pm2`).
- [ ] Reemplazar datos de demostración por el directorio y protocolos oficiales (MPPS).
- [x] Protocolos de vacunación y control prenatal (2026-12-16: 5 protocolos, enrutamiento y bandera roja de preeclampsia).
- [ ] Probar la app en un teléfono real y firmar el APK de release (`uploads/apks/version.json`).
- [ ] Pruebas e2e del frontend.

## Fechas de entrega

- P2 Full Stack: 2027-01-27 · P3 Streaming + automatización: 2027-02-17 · P4 Final desplegado: 2027-03-10.

## Próximo paso

- Preparar la entrega P2: `npm test`, build del frontend, captura de pantallas y ZIP solo con `prj04-coro-salud-ia/` (sin `node_modules`, `.env`, `dist`, `.git` ni APK).
