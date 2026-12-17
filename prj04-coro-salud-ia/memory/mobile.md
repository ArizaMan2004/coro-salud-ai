# memory/mobile.md · Coro Salud IA

## Móvil · Kotlin MVVM + Jetpack Compose + Retrofit

Bitácora técnica de la capa. Cada cambio termina con una viñeta fechada.

## Bitácora

- 2026-12-08 · mobile · Se creó el esqueleto del proyecto 04 (suite-unefa-2027).
- 2026-12-16 · mobile · App reescrita para el backend Express: pestañas Cerca (GPS), Orientar, Jornadas, Radar (reporte anónimo) y Verificar (QR).
- 2026-12-16 · mobile · Compila con JDK 17 + Android SDK 35 + Gradle 8.11.1 (wrapper incluido): `assembleDebug` correcto (APK ≈ 18 MB).
- 2026-12-16 · mobile · Paquete oficial `ve.edu.unefa.corosaludia` (namespace, applicationId y carpetas); URL por defecto del emulador `http://10.0.2.2:18504/`.
- 2026-12-16 · mobile · Modelos según la API renombrada (`alertState`, `campaignState`, `stockState`, `deliveryState`) y errores `{ message, code }`.
- 2026-12-16 · mobile · Regla ProGuard corregida para conservar los modelos de `data/` (apuntaba a un paquete `models` inexistente).
- 2026-12-16 · mobile · Pruebas JVM: 8 de la capa de datos (MockWebServer) y 5 de contrato contra la API real en 18504, incluido un comprobante QR real.

## Pantallas

- Cerca (centros abiertos por GPS), Orientar (orientador con banderas rojas), Jornadas, Radar (reporte anónimo + alertas cada 30 s), Verificar (lector QR de comprobantes).

## Decisiones

- `minSdk 26`, `targetSdk 35`, Kotlin 2.1.0, AGP 8.7.3, versión 2.0.0 (200).
- `AppContainer` manual en lugar de un framework de inyección.
- GPS con Fused Location; fuera de Coro – La Vela o sin permiso se usa el centro de Coro.
- Lector QR con `play-services-code-scanner` (sin permiso de cámara).
- App ciudadana sin inicio de sesión: no guarda JWT. Si se agrega sesión, el token irá en `EncryptedSharedPreferences`.
- URL del backend por `BuildConfig.API_BASE_URL` (`-PapiUrl=` en debug); tráfico en claro solo hacia 10.0.2.2 y localhost.

## Pendientes

- Probar en un teléfono real (GPS, lector QR, intents de mapas y llamada).
- Notificaciones push de alertas y jornadas.
- Firma del APK de release y publicación en `backend/uploads/apks/` con `version.json`.
- Pruebas instrumentadas de UI en emulador.
