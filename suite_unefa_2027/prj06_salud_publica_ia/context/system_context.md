# SYSTEM CONTEXT — Proyecto: Coro Salud Pública IA (`coro_salud_ia`)

## 1. DESCRIPCIÓN GENERAL DEL PROYECTO
Coro Salud Pública IA es una plataforma cívico-sanitaria de orientación preventiva, consulta en tiempo real de guardias e insumos en ambulatorios urbanos y vigilancia epidemiológica comunitaria desarrollada para el Municipio Miranda (Coro) y el eje Coro–La Vela. Integra un motor RAG (Retrieval-Augmented Generation) con búsqueda vectorial por similitud del coseno y una arquitectura Multi-Agente (`Router-Worker`) sobre Node.js 26 ESM y MongoDB.

## 2. PROBLEMA Y OPORTUNIDAD
### Problema
1. Los ciudadanos recorren múltiples ambulatorios en Coro buscando guardias pediátricas, nebulizaciones o vacunas sin información actualizada en tiempo real.
2. Congestión de la emergencia del Hospital Universitario Dr. Alfredo Van Grieken por cuadros leves que corresponden a atención primaria parroquial.
3. Detección tardía de agrupamientos geográficos de síntomas febriles o gastrointestinales en comunidades.

### Oportunidad
Implementar un sistema inteligente con agentes especializados alimentados con protocolos oficiales de atención primaria, directorios de ambulatorios GeoJSON e inventarios de insumos para orientar a la población con rigor ético y alertar tempranamente a las autoridades sanitarias.

## 3. REGLAS ÉTICAS Y DE NEGOCIO INMUTABLES
- **Prohibición Estricta de Prescripción:** Ningún agente puede recetar medicamentos ni emitir diagnósticos médicos definitivos; toda respuesta orientativa debe incluir descargo ético y derivación al centro asistencial correspondiente.
- **Detección de Banderas Rojas:** Ante síntomas críticos (dolor torácico, dificultad respiratoria severa, hemorragias), el agente activa inmediatamente protocolo de emergencia hacia el Hospital Universitario.
- **Radar Epidemiológico:** Si se registran ≥ 5 reportes comunitarios con similitud semántica ≥ 0.82 dentro de un radio de 500 metros en 24 horas, se emite alerta preventiva vía Socket.IO.

## 4. IDENTIDAD VISUAL Y ARQUITECTURA TÉCNICA
- **Paleta Institucional:** Verde Esmeralda Salud (`#065F46`), Turquesa Atención Primaria (`#0D9488`), Rojo Urgencia (`#DC2626`), Azul Insumo (`#0284C7`), Fondo Neutro (`#F8FAFC`).
- **Stack:** Node.js 26 ESM + Express 5 + Zod + MongoDB | Angular 22 Standalone + Signals + Bootstrap 5.3 | Kotlin MVVM | Despliegue en Ubuntu Server (`testing.atd-latam.com`, Puerto `18519`, Subdominio `https://coro-salud-ia.atd-latam.com`).
