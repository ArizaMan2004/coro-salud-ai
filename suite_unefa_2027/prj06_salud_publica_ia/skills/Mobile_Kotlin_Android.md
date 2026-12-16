# Mobile Kotlin Android

App Android nativa en `movil` con **Kotlin + MVVM + Jetpack Compose + Retrofit**.

## Estructura

```text
movil/app/src/main/java/ve/gob/falcon/corosalud/
├── MainActivity.kt
├── models/        # data classes (Facility, Supply, Orientation, RadarAlert...)
├── services/      # Retrofit ApiService + ApiClient + repositorio
├── screens/       # pantallas Compose (Inicio, Orientador, Centros, Insumos, Radar)
├── components/    # composables reutilizables (badges, estados de carga)
├── viewmodels/    # ViewModel + StateFlow por pantalla
└── ui/theme/      # Color.kt, Theme.kt
```

## Reglas

1. **MVVM:** la UI observa `StateFlow` del ViewModel; el ViewModel habla con el repositorio; el repositorio con Retrofit.
2. **Corrutinas:** `viewModelScope` + `suspend`; nunca bloquear el hilo principal.
3. **Base URL:** `http://10.0.2.2:3001/api/v1/` en emulador (localhost del host) o el dominio de producción; configurable en `ApiClient`.
4. **Manejo de errores:** mapear fallas a mensajes legibles y mostrarlos con Snackbar.
5. **Seguridad clínica:** mostrar el descargo ético y la derivación de emergencia en la UI.
6. **APK:** publicar en `backend/uploads/apks/` y actualizar `version.json` (`latestVersion`, `versionCode`, `apkUrl`, `changelog`).
7. **Manifest:** permiso `INTERNET`; tráfico claro solo para desarrollo local (`network_security_config`).
