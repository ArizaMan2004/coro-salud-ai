---
name: Mobile Kotlin Android
description: Convenciones de la app Kotlin MVVM de Coro Salud IA
---

App Android nativa en `mobile` con **Kotlin + MVVM + Jetpack Compose + Retrofit + corrutinas**.

## Estructura

```text
mobile/app/src/main/java/ve/edu/unefa/corosaludia/
├── CoroSaludApp.kt     # Application + AppContainer (dependencias)
├── MainActivity.kt     # Scaffold, franja de emergencia y navegación
├── data/               # Models, CoroApi (Retrofit), CoroRepository, LocationProvider, Labels
└── ui/
    ├── components/     # composables reutilizables
    ├── screens/        # una pantalla por pestaña
    ├── viewmodels/     # ViewModel + StateFlow por pantalla (coroFactory)
    └── theme/          # Color.kt, Theme.kt
```

## Reglas

1. **MVVM:** la UI observa `StateFlow` (`collectAsStateWithLifecycle`); el ViewModel llama al `CoroRepository`; el repositorio a Retrofit.
2. **Corrutinas:** `viewModelScope` + `suspend`; nunca bloquear el hilo principal. No capturar `CancellationException`.
3. **Errores:** el repositorio devuelve `Result<T>` con `AppError` (mensaje + sugerencia en español). La UI los muestra en Snackbar (`ErrorSnackbar`).
4. **Base URL:** `BuildConfig.API_BASE_URL`. Debug: `http://10.0.2.2:18504/` (emulador) o `-PapiUrl=`; release: dominio de producción.
5. **Modelos Gson:** campos opcionales anulables (Gson ignora los valores por defecto de Kotlin).
6. **Seguridad clínica:** descargo visible en respuestas del orientador; banderas rojas con botón para llamar al 911; franja de emergencia siempre visible.
7. **Privacidad:** ubicación solo con permiso y solo enviada cuando hace falta; nada se guarda en el teléfono. Reportes solo con GPS real.
8. **Permisos:** `INTERNET` y ubicación. El lector QR (Google Play services) no requiere cámara. Tráfico sin HTTPS solo a direcciones de desarrollo (`network_security_config`).
9. **Pruebas:** JVM con MockWebServer para la capa de datos y prueba de contrato contra la API real (`-PcoroApiUrl=`).
10. **APK:** publicar en `backend/uploads/apks/` y actualizar `version.json`.
