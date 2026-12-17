#!/usr/bin/env node
/**
 * Punto de entrada del servidor MCP "coro-salud" (transporte stdio).
 *
 * Variables de entorno (se configuran en el cliente MCP, nunca en el repositorio):
 *   CORO_API_URL        URL del backend (por defecto http://localhost:18504)
 *   CORO_MCP_EMAIL      cuenta de servicio con rol epidemiologo
 *   CORO_MCP_PASSWORD   su contraseña
 *
 * Importante: stdout está reservado al protocolo MCP; los registros van a stderr.
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CoroApiClient } from './api-client.js';
import { createCoroMcpServer } from './coro-mcp.js';

const api = new CoroApiClient({
  baseUrl: process.env.CORO_API_URL || 'http://localhost:18504',
  email: process.env.CORO_MCP_EMAIL,
  password: process.env.CORO_MCP_PASSWORD,
});

if (!api.hasCredentials) {
  console.error('[coro-mcp] Sin CORO_MCP_EMAIL/CORO_MCP_PASSWORD: solo funcionarán las consultas públicas.');
}

const server = createCoroMcpServer({ api });
await server.connect(new StdioServerTransport());
console.error(`[coro-mcp] Conector MCP listo (API: ${api.baseUrl}).`);
