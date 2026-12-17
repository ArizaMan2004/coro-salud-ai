---
name: MCP External Connectors
description: Conector MCP coro-salud y canales de aviso (Telegram, correo, webhook)
---

# MCP External Connectors

## Uso en el proyecto

El entorno OpenCode puede conectar servidores **MCP** (Model Context Protocol) como herramientas externas.

En este proyecto hay dos piezas:

- **Servidor MCP `coro-salud`** (`backend/microservices/mcp-connector/`): proceso aparte, por stdio, que un asistente usa para consultar el radar y las jornadas, programar o suspender jornadas y avisar a comités. Opera la API REST con una cuenta de servicio (rol `epidemiologo`); no toca la base de datos directamente.
- **Canales de entrega** (`backend/microservices/notifications/channels.js`): Telegram, correo y webhook firmado, usados por el backend para los avisos automáticos a comités.

## Reglas

1. **Secretos por entorno.** Las credenciales de conectores (correo, Telegram, webhooks) van en variables de entorno o en la configuración del cliente MCP, nunca en el repositorio.
2. **Mínimo privilegio.** Conectar solo servidores necesarios y con alcance limitado.
3. **Trazabilidad.** Registrar en `memory/architecture_decisions.md` qué conector se agregó y para qué.
4. **Datos sensibles.** No enviar textos de salud identificables a conectores externos.
5. **Fallback.** El código debe funcionar sin los conectores opcionales (por ejemplo, sin `AI_GATEWAY_API_KEY` se usa embedding local).

## Configuración típica

```jsonc
// .opencode/opencode.json (local, sin secretos comiteados)
{
  "mcp": {
    "nombre": { "type": "local", "command": ["..."], "enabled": true }
  }
}
```

Conectores implementados: correo (SMTP), Telegram (Bot API) y webhooks firmados (HMAC). Ver `backend/microservices/mcp-connector/README.md`.

## Cómo agregar un canal

1. Añadir el canal al enum `CHANNELS` (`api/committees/committee.model.js`) y su validación en `committees.routes.js`.
2. Implementar la entrega en `channels.js` lanzando `ChannelError` con un mensaje legible si falla.
3. Respetar `NOTIFY_DELIVERY=simulado` y no incluir datos personales en el mensaje.
4. Agregar una prueba en `tests/notifications.test.js` y registrar la decisión en `memory/architecture_decisions.md`.
