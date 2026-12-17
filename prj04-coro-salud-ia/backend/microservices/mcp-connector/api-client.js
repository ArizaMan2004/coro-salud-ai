/**
 * Cliente HTTP mínimo de la API de Coro Salud para el servidor MCP.
 * Inicia sesión con una cuenta de servicio (rol epidemiologo) y reintenta
 * una vez si el token expira. Los errores de la API se convierten en
 * mensajes legibles para el asistente.
 */
export class CoroApiError extends Error {
  constructor(message, { status, suggestion, details } = {}) {
    super(message);
    this.status = status;
    this.suggestion = suggestion;
    this.details = details;
  }
}

export class CoroApiClient {
  /**
   * @param {object} opts
   * @param {string} opts.baseUrl  p. ej. http://localhost:18504
   * @param {string} [opts.email]  cuenta de servicio
   * @param {string} [opts.password]
   * @param {typeof fetch} [opts.fetchImpl] inyectable para pruebas
   */
  constructor({ baseUrl, email, password, fetchImpl = fetch }) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.token = null;
  }

  get hasCredentials() {
    return Boolean(this.email && this.password);
  }

  async login() {
    if (!this.hasCredentials) {
      throw new CoroApiError('El conector MCP no tiene credenciales.', {
        suggestion: 'Define CORO_MCP_EMAIL y CORO_MCP_PASSWORD (cuenta con rol epidemiologo) en la configuración del cliente MCP.',
      });
    }
    const res = await this.raw('POST', '/api/auth/login', { email: this.email, password: this.password }, false);
    this.token = res.data.token;
    return res.data.user;
  }

  async request(method, path, body, { auth = true } = {}) {
    if (auth && !this.token) await this.login();
    try {
      return await this.raw(method, path, body, auth);
    } catch (err) {
      if (auth && err instanceof CoroApiError && err.status === 401) {
        await this.login();
        return this.raw(method, path, body, auth);
      }
      throw err;
    }
  }

  async raw(method, path, body, auth) {
    let res;
    try {
      res = await this.fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(auth && this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new CoroApiError(`No se pudo conectar con la API de Coro Salud en ${this.baseUrl}.`, {
        suggestion: 'Verifica que el backend esté encendido y que CORO_API_URL sea correcta.',
      });
    }
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      // Formato oficial de error: { message, code, suggestion?, details? }.
      const e = json ?? {};
      throw new CoroApiError(e.message ?? `La API respondió ${res.status}.`, {
        status: res.status,
        suggestion: e.suggestion,
        details: e.details,
      });
    }
    // Se devuelve el cuerpo completo: casi siempre { ok, data }, pero algunas rutas
    // agregan campos (p. ej. totals en /notifications).
    return json;
  }

  get(path, opts) {
    return this.request('GET', path, undefined, opts);
  }

  post(path, body, opts) {
    return this.request('POST', path, body, opts);
  }

  patch(path, body, opts) {
    return this.request('PATCH', path, body, opts);
  }
}
