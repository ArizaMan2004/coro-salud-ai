# Reglas de negocio y matriz funcional

## 1. Seguridad clínica (inmutable)

| Regla | Implementación actual |
| --- | --- |
| No diagnosticar | `UNSAFE_CLAIM` filtra respuestas del modelo; fallback seguro |
| No recetar ni indicar dosis | `MEDICAL_ACTION` bloquea la consulta antes del modelo y la respuesta después |
| Banderas rojas primero | `RED_FLAGS` se evalúa antes de RAG, modelo o escritura |
| Descargo ético | `DISCLAIMER` en toda orientación |
| Derivación | Hospital Universitario Dr. Alfredo Van Grieken + 911/171 |

## 2. Radar epidemiológico

- **Umbral:** ≥ 5 reportes con similitud ≥ 0,82 en radio ≤ 500 m y ventana ≤ 24 h.
- **Emisión:** Socket.IO, namespace `/radar`, evento `epidemiological-alert`.
- **Privacidad:** no se guarda el texto; vector + ubicación con TTL de 7 días (`reportedAt`).
- **Banderas rojas:** un reporte con signos críticos no se almacena como señal comunitaria; se responde con emergencia.

## 3. Roles y permisos (RBAC)

- **Estado actual:** lecturas públicas + envío de reportes anónimos y orientación. Sin autenticación.
- **Escrituras administrativas:** deshabilitadas hasta implementar JWT, roles y auditoría.
- **Roles previstos:** `ciudadano` (consulta/reporte), `operador` (gestión de catálogo), `admin` (usuarios y configuración).

## 4. Datos y calidad

- Coordenadas de centros marcadas como `approximate`/`unverified` cuando no están confirmadas.
- Catálogo e inventario son referencias institucionales, no disponibilidad en tiempo real.
- Zona horaria y locale: `es-VE`.

## 5. Privacidad

- Sin datos personales en las consultas: el texto del orientador no se persiste.
- Reportes comunitarios anónimos; ubicación precisa con expiración.
