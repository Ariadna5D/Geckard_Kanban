<img width="1893" height="732" alt="Geckard" src="https://github.com/user-attachments/assets/48ab6a63-9e58-4ffb-973f-a38eee4ef13b" />

<h1 align="center">Geckard</h1>

<p align="center">
  <strong>Kanban + Scrumban para equipos técnicos: simple de usar, con control real de permisos.</strong>
</p>

<p align="center">
  <a href="https://geckard.ariadnadelgado.dev"><img alt="Demo online" src="https://img.shields.io/badge/demo-online-8b5cf6?style=for-the-badge"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React_19-20232a?style=for-the-badge&logo=react&logoColor=61dafb">
  <img alt="NestJS 11" src="https://img.shields.io/badge/NestJS_11-e0234e?style=for-the-badge&logo=nestjs&logoColor=white">
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-47a248?style=for-the-badge&logo=mongodb&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ed?style=for-the-badge&logo=docker&logoColor=white">
</p>

---

## 🦎 Pruébalo ahora

> [!TIP]
> **[geckard.ariadnadelgado.dev](https://geckard.ariadnadelgado.dev)** → pulsa **«Entrar con la cuenta demo»**. Sin registro.
>
> - Empieza por el tablero **«Empieza aquí · Tour de Geckard»**: cada tarjeta es una función con los pasos para probarla.
> - Los pagos usan **Stripe en modo test**: tarjeta `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
> - Los datos de la demo **se reinician cada hora**. Rompe lo que quieras.

<p align="center">
  <img src="docs/screenshots/demo.gif" alt="Mover tarjetas entre columnas en Geckard" width="900">
</p>

## 💡 Qué es

Las herramientas de gestión de proyectos suelen caer en un extremo: muy completas pero pesadas de configurar, o muy simples y sin control de permisos ni estimación. **Geckard** busca el punto intermedio: un tablero rápido de usar, con roles por tablero, sprints, planning poker y métricas de cierre.

¿Por qué un gecko? Un tablero Kanban clásico son notas pegadas en una pared, y los geckos son ágiles y trepan por las paredes.

## ✨ Funcionalidades

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/tablero.png" alt="Tablero con columnas y tarjetas">
      <h3>🧩 Tableros con drag and drop</h3>
      Columnas y tarjetas que se arrastran con ratón o en el móvil. Ordenación fraccional: mover una tarjeta solo actualiza esa tarjeta. Actualización optimista con <i>rollback</i> si el servidor rechaza el cambio.
    </td>
    <td width="50%">
      <img src="docs/screenshots/detalle-tarea.png" alt="Detalle de una tarea">
      <h3>📝 Tareas completas</h3>
      Descripción en Markdown, etiquetas, prioridad, fecha límite, checklist, enlaces y personas asignadas. Atajos de teclado para lo más repetido.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/sprint-resumen.png" alt="Resumen de un sprint cerrado">
      <h3>🏃 Sprints con resumen al cerrar</h3>
      Inicia un sprint, trabaja y ciérralo: Geckard guarda una foto del estado y genera el resumen con porcentaje completado, ritmo diario, puntos entregados y etiquetas.
    </td>
    <td width="50%">
      <img src="docs/screenshots/sprint-puntos.png" alt="Gráfica de story points">
      <h3>🎯 Story points y planning poker</h3>
      Cada miembro vota en escala de Fibonacci. Los votos son anónimos y la estimación final es la media ajustada a la escala.
    </td>
  </tr>
</table>

Y además:

- 👥 **Roles por tablero** (propietario, admin, editor, viewer) con autorización basada en políticas.
- 🔔 **Invitaciones en tiempo real** por WebSocket.
- 💳 **Planes Free, Pro y Team** con Stripe: checkout, portal de cliente y webhook firmado. Cada plan cambia límites reales (colaboradores, sprints guardados, historial).
- 🕓 **Historial de actividad**, archivado y restauración de tarjetas y columnas.
- 🔍 **Filtros y ordenación**: por prioridad, etiquetas y texto del título.
- 📱 **Adaptado al móvil**: el arrastre táctil distingue entre desplazarse y mover una tarjeta.

<details>
<summary><b>📊 Más capturas del resumen de sprint</b></summary>
<br>
<img src="docs/screenshots/sprint-resultado.png" alt="Resultado del sprint">
<img src="docs/screenshots/sprint-ritmo.png" alt="Ritmo diario del sprint">
<img src="docs/screenshots/sprint-flujo-etiquetas.png" alt="Reparto por columnas y etiquetas">
</details>

## 🛠️ Stack

| Capa | Tecnologías |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4, componentes estilo shadcn/ui, dnd-kit, Zustand, React Hook Form, Recharts |
| **Backend** | NestJS 11, MongoDB con Mongoose, JWT con Passport, CASL, Socket.IO, Stripe, Swagger |
| **Infraestructura** | Docker Compose, nginx, VPS con Dokploy y Traefik, HTTPS con Let's Encrypt, GitHub Actions |

## 🏗️ Arquitectura

```mermaid
flowchart LR
    U([Navegador]) -->|HTTPS| T[Traefik]
    T --> N[nginx<br/>SPA de React]
    N -->|/api| A[API NestJS]
    N -->|/socket.io| A
    A --> M[(MongoDB)]
    A <-->|checkout y webhook| S[Stripe]
```

Todo corre en contenedores con Docker Compose. nginx sirve el frontend y hace de proxy hacia la API y el WebSocket, así que la app vive en un solo dominio y sin problemas de CORS. MongoDB no se expone fuera de la red interna.

## 🔐 Decisiones técnicas

- **Autorización con CASL.** Cada ruta de tableros y tareas pasa por un *guard* que comprueba el rol del usuario en ese tablero concreto, no solo si ha iniciado sesión.
- **Pagos fiables.** El plan solo cambia cuando llega el webhook de Stripe con la firma verificada, nunca porque el navegador vuelva a la página de éxito.
- **Seguridad por capas.** Helmet, validación estricta de DTO (se rechazan los campos no esperados), límite de intentos en login y registro, CORS cerrado en producción y JWT con caducidad.
- **Sincronización.** Actualización optimista al mover tarjetas, refresco silencioso del tablero cada 30 s y al volver a la pestaña. El WebSocket se reserva para las notificaciones.
- **Demo pública protegida.** Las cuentas demo no se pueden editar ni borrar, el buscador de usuarios no expone correos, y un *seed* programado restaura los datos cada hora.
- **Secretos fuera del repositorio.** Toda la configuración va en variables de entorno; `.env.example` documenta cada una.

## 🚀 Ejecutar en local

Necesitas Docker.

```bash
git clone https://github.com/Ariadna5D/Geckard_Kanban.git
cd Geckard_Kanban
cp .env.example .env   # rellena los valores
```

**Entorno de desarrollo** (recarga en caliente; front en `http://localhost:5173`):

```bash
docker compose -f docker-compose.dev.yml up --build
```

**Como en producción** (en `http://localhost`):

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d
docker compose exec backend npm run seed
```

La documentación de la API (Swagger) está en `/api/docs` en el entorno de desarrollo.

## ☁️ Despliegue

La demo corre en un VPS propio con **Dokploy**: despliega este mismo `docker-compose.yml` desde GitHub, gestiona las variables de entorno y el certificado HTTPS, y ejecuta el *seed* de la demo cada hora como tarea programada.

Antes estuvo desplegado en una **Raspberry Pi** con Docker Compose, Portainer y Cloudflare Tunnel, con despliegue continuo desde GitHub Actions mediante un *runner* propio.

## 🗺️ Siguientes pasos

- [ ] Ampliar los tests: lógica de permisos, sprints y flujo e2e completo
- [ ] CI con lint, tests y build en cada *pull request*
- [ ] Sincronización completa del tablero por WebSocket
- [ ] Entorno demo independiente para cada visitante

## 👩‍💻 Autora

**Ariadna Delgado Santana** · [GitHub](https://github.com/Ariadna5D)

Distribuido bajo licencia [MIT](LICENSE).
