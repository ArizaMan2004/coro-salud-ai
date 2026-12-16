# MEMORY.md — Móvil

## Estado (2026-12-16)

- App reescrita para el backend Express (Prompt 4.1): pestañas Cerca (GPS), Orientar, Jornadas, Radar (reporte anónimo) y Verificar (QR).
- **Compila** con JDK 17 + Android SDK 35 + Gradle 8.11.1 (wrapper incluido): `assembleDebug` ✅ (APK ≈18 MB).
- Pruebas JVM: 8 de la capa de datos (MockWebServer) ✅ y 5 de contrato contra la API real ✅ (incluye un comprobante QR real emitido desde la consola web).
- Sin probar aún en emulador ni teléfono (no hay emulador en el equipo de desarrollo).

## Decisiones

- Paquete `ve.gob.falcon.corosalud`, `minSdk 26`, `targetSdk 35`, Kotlin 2.1.0, AGP 8.7.3, versión 2.0.0 (200).
- `AppContainer` manual en lugar de un framework de inyección (proyecto pequeño).
- GPS con Fused Location; si no hay permiso o la persona está fuera de Coro – La Vela se usa el centro de Coro.
- Lector QR con `play-services-code-scanner` (sin permiso de cámara).
- Radar por consulta cada 30 s mientras la pantalla está visible (sin Socket.IO en móvil por ahora).
- URL del backend por `BuildConfig.API_BASE_URL` (`-PapiUrl=` en debug).

## Pendientes

- Probar en un teléfono real (GPS, lector QR, intents de mapas y llamada).
- Notificaciones push de alertas del radar y de jornadas.
- Firma del APK de release y publicación en `backend/uploads/apks/`.
- Pruebas instrumentadas de UI (Compose) en emulador.
