# Móvil

Aplicación Android nativa de Coro Salud Pública IA: **Kotlin + MVVM + Jetpack Compose + Retrofit**.

```text
movil/
├── app/
│   ├── build.gradle.kts
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/ve/gob/falcon/corosalud/
│       │   ├── MainActivity.kt
│       │   ├── models/        # data classes de la API
│       │   ├── services/      # Retrofit, cliente HTTP y repositorio
│       │   ├── screens/       # Inicio, Orientador, Centros, Insumos, Radar
│       │   ├── components/    # composables reutilizables
│       │   ├── viewmodels/    # ViewModel + StateFlow
│       │   └── ui/theme/      # colores y tema Material 3
│       └── res/              # strings, tema y configuración de red
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
└── README.md
```

## Compilar el APK

1. Abrir `movil/` en Android Studio (JDK 17, SDK 35).
2. Si no existe el Gradle wrapper, dejá que Android Studio lo sincronice (o ejecutá `gradle wrapper` con Gradle 8.9+).
3. Ajustar la `BASE_URL` en `services/ApiClient.kt`:
   - Emulador: `http://10.0.2.2:3001/api/v1/`
   - Dispositivo en la misma red: `http://<IP-del-servidor>:3001/api/v1/`
   - Producción: `https://coro-salud-ia.atd-latam.com/api/v1/`
3. `Build > Build Bundle(s)/APK(s) > Build APK(s)`.
4. Publicar el APK en `../backend/uploads/apks/` y actualizar `version.json`.
## Pantallas

- **Inicio:** resumen del catálogo y accesos.
- **Orientador:** consulta preventiva con descargo ético y aviso de emergencia.
- **Centros:** red ambulatoria y guardias.
- **Insumos:** inventario y verificación por código QR.
- **Radar:** estadísticas 24 h y envío de señales comunitarias anónimas.
