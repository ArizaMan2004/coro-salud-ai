# Coro Salud — workspace

Repositorio de trabajo del proyecto **Coro Salud Pública IA** (UNEFA, Inteligencia Artificial, semestre 2-2026).

- Estructura académica y gobernanza: [`suite_unefa_2027/`](./suite_unefa_2027)
- Proyecto: [`suite_unefa_2027/prj06_salud_publica_ia/`](./suite_unefa_2027/prj06_salud_publica_ia)

## Arranque rápido

```cmd
:: Desarrollo (API 3001 + Angular 4200)
suite_unefa_2027\prj06_salud_publica_ia\backend\server\scripts\dev-stack.cmd

:: Producción-like (un solo puerto 3001)
suite_unefa_2027\prj06_salud_publica_ia\backend\server\scripts\start-stack.cmd
```

## Nota

La raíz conserva una aplicación **Next.js heredada** (`app/`, `components/`, `lib/`, `public/`) que no forma parte del stack de Coro Salud y no se modifica. El código activo vive en `suite_unefa_2027/`.
