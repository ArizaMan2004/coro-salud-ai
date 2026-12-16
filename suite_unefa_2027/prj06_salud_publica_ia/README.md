# Coro Salud Pública IA

Sistema de orientación preventiva y vigilancia comunitaria para el **Municipio Miranda (Coro)** y el **eje Coro-La Vela**, estado Falcón, Venezuela.

> Orientación general de salud pública. **No** emite diagnósticos definitivos, **no** receta medicamentos ni dosis. Ante una emergencia: **911 / 171** y **Hospital Universitario Dr. Alfredo Van Grieken**.

## Estructura

```text
prj06_salud_publica_ia/
├── .opencode/        Configuración del agente (opencode.json, skills, agents, commands)
├── AGENTS.md         Reglas del proyecto
├── MEMORY.md         Memoria del proyecto
├── context/          Contexto de negocio y contratos
├── skills/           Guías metodológicas
├── memory/           Decisiones y errores resueltos
├── infra-docs/       Diagramas, imágenes y documentación teórica
├── backend/          API Express 5 ESM + Zod + Mongoose · public/ (SPA) · server/ (despliegue)
├── frontend/         Angular 22 Standalone + Signals + Bootstrap 5.3 + Leaflet
└── movil/            Android Kotlin MVVM (Jetpack Compose + Retrofit)
```

## Requisitos

| Herramienta | Versión usada |
| --- | --- |
| Node.js | 26.x |
| npm | 11.x |
| MongoDB | 9.0 en `127.0.0.1:27017` (o Atlas) |
| Android Studio | Para compilar el APK móvil (Kotlin/JDK 17) |

## Arranque

```cmd
:: Producción-like (un solo puerto, 3001)
backend\server\scripts\start-stack.cmd

:: Desarrollo (API en 3001 + Angular en 4200)
backend\server\scripts\dev-stack.cmd
```

Variables de entorno en `backend/.env` (copia `backend/.env.example`; ahí están todas las opciones):

```env
MONGO_URI=mongodb://127.0.0.1:27017/db_coro_salud_ia
PORT=3001
CORS_ORIGINS=http://localhost:4200,http://localhost:3001
LOCAL_EMERGENCY_CONTACTS=911, 171
```

## Calidad

```cmd
npm --prefix backend test          :: 30 pruebas, 5 suites (MongoDB en memoria)
npm --prefix frontend run build    :: escribe en backend/public
```

## Funcionalidades

- **Orientador preventivo** con detección de banderas rojas, bloqueo de recetas/dosis/diagnósticos y RAG sobre protocolos aprobados.
- **Red ambulatoria y guardias** con filtros por parroquia, tipo, guardia y texto.
- **Insumos y vacunas** con existencias por centro en vivo y **comprobantes QR** de entrega verificables desde la app o la web.
- **Radar epidemiológico en vivo** por Socket.IO (namespace `/radar`), con privacidad por TTL.
- **Gestión** de solo lectura hasta contar con autenticación, roles y auditoría.

## Despliegue

- Servidor Ubuntu: `testing.atd-latam.com` (puerto `18519`).
- Subdominio: `https://coro-salud-ia.atd-latam.com`.
- PM2: `backend/ecosystem.config.cjs`.
