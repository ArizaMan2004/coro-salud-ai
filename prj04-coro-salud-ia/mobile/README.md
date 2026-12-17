# Móvil — App Android Coro Salud

App nativa **Kotlin + MVVM + Jetpack Compose + Retrofit + corrutinas** (Prompt 4.1 / OE4).

## Pantallas

| Pestaña | Qué hace | API |
| --- | --- | --- |
| **Cerca** | Ambulatorios, CDI y hospital **abiertos ahora** más cercanos por GPS, con filtro por especialidad, "Cómo llegar" (app de mapas) y "Llamar"; búsqueda de insumos y vacunas | `GET /api/ambulatories/nearest`, `/supplies/availability` |
| **Orientar** | Chat con el orientador sanitario (banderas rojas → botón 911) | `POST /api/ai/dispatch` |
| **Jornadas** | Jornadas de vacunación, control prenatal, etc., por parroquia | `GET /api/campaigns` |
| **Radar** | Alertas abiertas y estadísticas 24 h (se actualiza cada 30 s) + **reporte comunitario anónimo** con el GPS | `GET /api/epidemic-alerts`, `/stats`, `POST /reports` |
| **Verificar** | **Escanea el QR** de un comprobante de entrega de insumos (o escribe el código) y confirma si es válido | `GET /api/deliveries/verify/:code` |

La franja roja superior (911 y 171 · Hospital Van Grieken) abre el marcador en cualquier pantalla.

## Privacidad y permisos

- **Ubicación:** solo si la persona la concede. Sin permiso, o fuera de Coro – La Vela, se usa el centro de Coro y se explica.
  Los reportes comunitarios exigen la ubicación real del GPS.
- **Cámara:** no se pide. El lector QR es el módulo de Google Play services, que corre fuera de la app.
- La app no guarda conversaciones, reportes ni ubicaciones.

## Estructura

```text
app/src/main/java/ve/edu/unefa/corosaludia/
├── CoroSaludApp.kt         # Application + AppContainer (API, repositorio, GPS)
├── MainActivity.kt         # Scaffold, franja de emergencia, navegación de 5 pestañas
├── data/                   # Models, CoroApi (Retrofit), CoroRepository (errores legibles),
│                           # LocationProvider (Fused Location), Labels (español, fechas en hora VE)
└── ui/
    ├── components/         # chips, tarjetas, botón 911, Snackbar de errores, intents de mapas/llamada
    ├── screens/            # Nearby, Guide, Campaigns, Radar, Verify
    ├── viewmodels/         # un ViewModel + StateFlow por pantalla
    └── theme/              # paleta institucional
app/src/test/               # pruebas JVM (MockWebServer) + contrato contra la API real
```

## Compilar

Requisitos: JDK 17 y Android SDK 35 (Android Studio los trae). El proyecto incluye el **Gradle wrapper**.

```powershell
cd mobile
.\gradlew.bat assembleDebug              # APK en app/build/outputs/apk/debug/app-debug.apk
.\gradlew.bat testDebugUnitTest          # 8 pruebas de la capa de datos
```

Si compilas sin Android Studio, crea `mobile/local.properties` con `sdk.dir=<ruta del Android SDK>` (no se sube al repo).

### URL del backend

- **Emulador:** por defecto `http://10.0.2.2:18504/` (el localhost del PC visto desde el emulador; el backend usa el puerto oficial 18504).
- **Teléfono en la misma red:** `.\gradlew.bat assembleDebug -PapiUrl=http://<IP-del-PC>:18504/` y agrega esa IP a
  `res/xml/network_security_config.xml` (el tráfico sin HTTPS solo se permite a direcciones de desarrollo).
- **Release:** `https://coro-salud-ia.atd-latam.com/`.

### Prueba de contrato contra la API real

Con el backend encendido (`npm run dev:memory`, puerto 18504):

```powershell
.\gradlew.bat testDebugUnitTest -PcoroApiUrl=http://localhost:18504/
# opcional: verificar un comprobante emitido desde la consola web
.\gradlew.bat testDebugUnitTest -PcoroApiUrl=http://localhost:18504/ -PcoroDeliveryCode=<código>
```

## Publicar el APK

1. `.\gradlew.bat assembleRelease` (firmado con la llave del proyecto, que **no** va al repositorio).
2. Copiar el APK a `../backend/uploads/apks/` y actualizar `version.json` (`latestVersion`, `versionCode`, `apkUrl`, `changelog`).
