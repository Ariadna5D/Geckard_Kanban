<img width="1893" height="732" alt="Geckard" src="https://github.com/user-attachments/assets/48ab6a63-9e58-4ffb-973f-a38eee4ef13b" />

<p align="center">
  <strong>Kanban + Scrumban para equipos técnicos: simple de usar, con control real de permisos.</strong>
</p>

<p align="center">
  <a href="https://geckard.ariadnadelgado.dev"><b>Demo</b></a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#ejecutar-en-local">Ejecutar en local</a> ·
  <a href="#decisiones-técnicas">Decisiones técnicas</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb">
  <img alt="NestJS" src="https://img.shields.io/badge/NestJS_11-e0234e?logo=nestjs&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-47a248?logo=mongodb&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ed?logo=docker&logoColor=white">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-8b5cf6">
</p>

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Mover tarjetas entre columnas en Geckard" width="900">
</p>

> [!TIP]
> **Pruébalo sin registrarte:** entra en [geckard.ariadnadelgado.dev](https://geckard.ariadnadelgado.dev) y pulsa **«Entrar con la cuenta demo»**. Empieza por el tablero **«Empieza aquí · Tour de Geckard»**. Los pagos usan Stripe en modo test (tarjeta `4242 4242 4242 4242`) y los datos se reinician cada hora.

Las herramientas de gestión de proyectos suelen caer en un extremo: muy completas pero pesadas de configurar, o muy simples y sin permisos ni estimación. Geckard busca el punto intermedio: un tablero rápido de usar, con roles por tablero, sprints, planning poker y métricas de cierre.

## Funcionalidades

- **Tableros con drag and drop**: columnas y tarjetas que se arrastran con ratón o en el móvil, con actualización optimista.
- **Tareas completas**: descripción en Markdown, etiquetas, prioridad, fecha límite, checklist, enlaces y personas asignadas.
- **Sprints**: inicia, trabaja y cierra; al cerrar se genera un resumen con porcentaje completado, ritmo diario, puntos y etiquetas.
- **Planning poker**: votos anónimos en escala de Fibonacci; la estimación es la media ajustada a la escala.
- **Roles por tablero**: propietario, admin, editor y viewer.
- **Invitaciones en tiempo real** por WebSocket.
- **Planes Free, Pro y Team** con Stripe; cada plan cambia límites reales.
- **Historial de actividad**, archivado y restauración, filtros y atajos de teclado.

## Capturas

<p align="center">
  <img src="docs/screenshots/tablero.png" alt="Tablero con columnas y tarjetas" width="900">
</p>

<p align="center">
  <img src="docs/screenshots/detalle-tarea.png" alt="Detalle de una tarea" width="420">
</p>

<p align="center">
  <img src="docs/screenshots/sprint-resumen.png" alt="Resumen de un sprint cerrado" width="900">
</p>

<details>
<summary><b>Más gráficas del resumen de sprint</b></summary>
<br>
<img src="docs/screenshots/sprint-puntos.png" alt="Story points en el tiempo">
<img src="docs/screenshots/sprint-flujo-etiquetas.png" alt="Reparto por columnas y etiquetas">
</details>

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, dnd-kit, Zustand, Recharts
- **Backend:** NestJS 11, MongoDB (Mongoose), JWT, CASL, Socket.IO, Stripe
- **Infraestructura:** Docker Compose, nginx, VPS con Dokploy, GitHub Actions

## Decisiones técnicas

- **Autorización con CASL**: cada ruta comprueba el rol del usuario en ese tablero concreto, no solo que haya iniciado sesión.
- **Pagos fiables**: el plan solo cambia cuando llega el webhook de Stripe con la firma verificada.
- **Seguridad**: Helmet, validación estricta de datos de entrada, límite de intentos en el login y CORS cerrado en producción.
- **Demo pública protegida**: las cuentas demo no se pueden editar ni borrar, y un proceso programado restaura los datos cada hora.

## Ejecutar en local

Necesitas Docker.

```bash
git clone https://github.com/Ariadna5D/Geckard_Kanban.git
cd Geckard_Kanban
cp .env.example .env   # rellena los valores
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d
docker compose exec backend npm run seed
```

La app queda en `http://localhost`. Para desarrollar con recarga en caliente, usa `docker-compose.dev.yml` (front en `http://localhost:5173` y Swagger en `/api/docs`).

## Licencia

[MIT](LICENSE) · Hecho por [Ariadna Delgado Santana](https://github.com/Ariadna5D)
