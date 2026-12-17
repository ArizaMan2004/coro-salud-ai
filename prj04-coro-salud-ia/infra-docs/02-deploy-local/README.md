# Deploy local · Coro Salud IA

Puerto `18504` · base `db_prj04_coro_salud`.

1. Validar estructura y políticas oficiales:
   `node infra-docs/02-deploy-local/validar-prj04.mjs`.
2. Probar: `npm --prefix backend test` (70 pruebas, MongoDB en memoria).
3. Compilar el frontend hacia `backend/public`:
   `npm --prefix frontend run build`.
4. Levantar en Windows:
   - `start-stack.cmd` → compila y sirve todo en `http://localhost:18504`.
   - `dev-stack.cmd` → API con recarga + Angular en `http://localhost:4200` (proxy a 18504).
   - Sin MongoDB instalado: `npm --prefix backend run dev:memory`.
5. Verificar el health del subdominio:
   `node infra-docs/02-deploy-local/verify-public.mjs`.
6. Desplegar:
   `bash infra-docs/01-servidor/nginx-pm2/deploy.sh`.
