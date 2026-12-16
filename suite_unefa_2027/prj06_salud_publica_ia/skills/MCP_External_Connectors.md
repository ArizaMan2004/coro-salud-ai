# MCP External Connectors

## Uso en el proyecto

El entorno OpenCode puede conectar servidores **MCP** (Model Context Protocol) como herramientas externas. En este proyecto se usan para desarrollo y despliegue, no para el runtime de la API.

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

Conectores previstos: correo institucional, notificaciones Telegram y webhooks de alertas del radar.
