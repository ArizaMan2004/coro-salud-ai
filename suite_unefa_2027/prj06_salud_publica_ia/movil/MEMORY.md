# MEMORY.md — Móvil

## Estado

- Scaffold Android completo: Gradle Kotlin DSL, Jetpack Compose (Material 3), navegación, Retrofit + Gson, corrutinas, MVVM con `StateFlow`.
- Consume la misma API REST que la web (`/api/v1`).
- Sin compilar en este entorno: no hay JDK/Android SDK instalados. Requiere Android Studio.

## Decisiones

- Paquete: `ve.gob.falcon.corosalud`.
- `minSdk 26`, `targetSdk 35`, Kotlin 2.1.0, AGP 8.7.3.
- Tráfico claro permitido solo a `10.0.2.2` y `localhost` (desarrollo).

## Pendientes

- Probar en emulador/dispositivo y generar el primer APK.
- Integrar Socket.IO para alertas en vivo (actualmente consulta periódica de estadísticas).
- Notificaciones push de alertas del radar.
