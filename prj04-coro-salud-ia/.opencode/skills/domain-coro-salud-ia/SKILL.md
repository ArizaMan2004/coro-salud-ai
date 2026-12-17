---
name: Coro Salud IA Domain
description: Reglas de negocio y datos del proyecto Coro Salud IA (red ambulatoria, insumos y radar epidemiológico de Coro)
---

## Dominio

Red ambulatoria de Coro, insumos y radar epidemiológico (Municipio Miranda y eje Coro – La Vela, Falcón).
Orientación preventiva: **nunca** diagnóstico, recetas ni dosis.

## Entidades (colecciones)

`users`, `ambulatories` (con guardias), `supplies`, `supplyStocks`, `protocolDocuments`, `protocolChunks`,
`communityReports`, `epidemicAlerts`, `campaigns`, `committees`, `notifications`, `deliveries`, `dispatchLogs`.
Detalle en `infra-docs/00-global/MODELO-DATOS.md`.

Cada entidad lleva `status: Boolean` (borrado lógico), `timestamps` e índices. Los estados de negocio usan
`<entidad>State` (`alertState`, `stockState`, `campaignState`, `deliveryState`, `guardState`, `documentState`, `notificationState`).

## Reglas que no se negocian

1. Banderas rojas antes de cualquier modelo, RAG o escritura (`api/ai/agents/redFlagAgent.js`).
2. RAG: umbral `RAG_MIN_SCORE=0.75`; por debajo → "Sin datos verificados" y no se llama al LLM.
3. Toda salida del orientador pasa por `DispatchOutputSchema` (Zod) con las reglas éticas.
4. Radar: ≥ 5 reportes, similitud ≥ 0,82, radio 500 m, ventana 24 h.
5. Privacidad: no se guarda texto del ciudadano ni datos de quien recibe un insumo; reportes archivados a 7 días.
6. IA: timeout, máximo 2 reintentos y registro de lo enviado y su costo.

## Flujo

1. Leer `AGENTS.md`, `memory/backend.md` y `memory/frontend.md` (y `memory/mobile.md` si toca la app).
2. Verificar que el puerto 18504 y la base db_prj04_coro_salud no cambiaron.
3. Implementar el cambio en una sola capa; si cambia un campo de la API, actualizar frontend, móvil y MCP en el mismo cambio.
4. Correr `npm test` (backend) y el build o las pruebas de la capa tocada.
5. Registrar la entrada en la memoria de la capa.
6. Reportar qué falta para el siguiente corte.
