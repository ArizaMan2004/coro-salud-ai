# Conector MCP institucional — `coro-salud`

Servidor **Model Context Protocol** (Prompt 3.1 / OE5) que permite a un asistente de IA (OpenCode, Claude Code,
Claude Desktop…) consultar el radar epidemiológico y las jornadas preventivas, programar o suspender jornadas y
**avisar a los comités de salud por parroquia**.

El servidor no toca la base de datos: opera la API REST con una cuenta de servicio, así que aplican las mismas
validaciones Zod, roles y la aduana ética (ningún aviso puede indicar medicamentos, dosis ni diagnósticos).

```text
Asistente IA ──MCP (stdio)──► coro-mcp ──HTTP + JWT──► API Express ──► comités (Telegram / correo / webhook)
```

Los avisos automáticos (alerta nueva del radar, jornada programada o suspendida) los emite el backend por sí solo;
el servidor MCP sirve para consultas y acciones asistidas.

## Herramientas

| Herramienta | Tipo | Qué hace |
| --- | --- | --- |
| `consultar_alertas` | lectura | Alertas del radar (por defecto las abiertas) |
| `estadisticas_radar` | lectura | Reportes 24 h por parroquia y categoría, regla del radar |
| `listar_jornadas` | lectura | Próximas jornadas (filtro por parroquia) |
| `listar_comites` | lectura | Comités, parroquias, canales (contactos enmascarados) |
| `historial_avisos` | lectura | Bandeja de salida: enviados, simulados, fallidos |
| `programar_jornada` | acción | Crea una jornada (por código de centro o lugar) y avisa a los comités |
| `suspender_jornada` | acción | Cancela una jornada y avisa la suspensión |
| `enviar_aviso` | acción | Aviso preventivo libre a comités de una o más parroquias |
| `actualizar_alerta` | acción | Cambia el estado de una alerta con nota |
| `reintentar_avisos_fallidos` | acción | Reintenta la entrega de los avisos fallidos |

Recurso: `coro://reglas-seguridad` (descargo, contactos de emergencia, banderas rojas y regla del radar).

## Configuración

Variables de entorno del servidor MCP (en la configuración del cliente, **nunca** en el repositorio):

| Variable | Uso |
| --- | --- |
| `CORO_API_URL` | URL del backend (por defecto `http://localhost:18504`) |
| `CORO_MCP_EMAIL` | Cuenta de servicio con rol `epidemiologo` (créala con `POST /api/users` como admin) |
| `CORO_MCP_PASSWORD` | Contraseña de esa cuenta |

Sin credenciales solo funcionan las consultas públicas (`listar_jornadas`, `estadisticas_radar`).

### OpenCode

Ya está declarado en `prj04-coro-salud-ia/opencode.json` (sección `mcp`); solo exporta las variables antes de abrir OpenCode:

```powershell
$env:CORO_MCP_EMAIL = "servicio-mcp@coro-salud.local"
$env:CORO_MCP_PASSWORD = "<contraseña de la cuenta de servicio>"
```

### Claude Code / Claude Desktop

```json
{
  "mcpServers": {
    "coro-salud": {
      "command": "node",
      "args": ["<ruta>/prj04-coro-salud-ia/backend/microservices/mcp-connector/server.js"],
      "env": {
        "CORO_API_URL": "http://localhost:18504",
        "CORO_MCP_EMAIL": "servicio-mcp@coro-salud.local",
        "CORO_MCP_PASSWORD": "<contraseña>"
      }
    }
  }
}
```

## Canales de entrega (backend)

| Variable | Canal |
| --- | --- |
| `NOTIFY_DELIVERY=simulado` (por defecto) | Nada sale del servidor: los avisos quedan en la bandeja como `SIMULADO` |
| `NOTIFY_DELIVERY=real` + `TELEGRAM_BOT_TOKEN` | Telegram (`chat_id` o `@canal` del comité) |
| `NOTIFY_DELIVERY=real` + `SMTP_URL` / `SMTP_FROM` | Correo |
| `NOTIFY_DELIVERY=real` (+ `WEBHOOK_SECRET` opcional) | Webhook HTTPS con firma `X-Coro-Signature: sha256=<HMAC>` |

Los mensajes solo llevan datos agregados (categoría, parroquia, conteos, fechas, recomendaciones); nunca textos de
ciudadanos. Un canal sin credenciales deja el aviso `FALLIDO` con un motivo legible y se puede reintentar.

## Prueba rápida

```powershell
cd backend
npm test            # incluye tests/mcp.test.js (cliente MCP real contra la API) y tests/notifications.test.js
npm run mcp         # arranca el servidor MCP por stdio (para conectarlo desde un cliente)
```
