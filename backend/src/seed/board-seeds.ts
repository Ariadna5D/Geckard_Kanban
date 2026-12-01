import { Types } from 'mongoose';
import { BoardRole } from '../boards/schemas/board.schema';
import { TaskPriority } from '../tasks/schemas/task.schema';
import { DEMO_BOARD_SLUGS } from './constants';
import {
  buildColumns,
  insertActivity,
  insertTasksForBoard,
  SeedModels,
} from './helpers';
import {
  activeSprintStart,
  buildClosedSprintRecords,
  daysFrom,
  SPRINT_LENGTH_DAYS,
} from './sprint-data';

type SeedContext = {
  models: SeedModels;
  userIdByEmail: Record<string, Types.ObjectId>;
  now: Date;
};

const ADMIN = 'admin@admin.com';
const PRO = 'pro.demo@mail.com';
const FREE = 'free.demo@mail.com';
const EVA = 'eva.front@demo.mail';
const LEO = 'leo.back@demo.mail';
const NOA = 'noa.qa@demo.mail';
const TEO = 'teo.devops@demo.mail';

const L = {
  frontend: { name: 'frontend', color: 'blue' },
  backend: { name: 'backend', color: 'green' },
  ux: { name: 'ux', color: 'purple' },
  bug: { name: 'bug', color: 'red' },
  infra: { name: 'infra', color: 'orange' },
  qa: { name: 'qa', color: 'yellow' },
  docs: { name: 'docs', color: 'gray' },
  pagos: { name: 'pagos', color: 'sky' },
  tour: { name: 'tour', color: 'purple' },
} as const;

// Tablero principal: un equipo real a mitad de sprint, con historial de sprints
export async function seedShowcaseBoard(context: SeedContext): Promise<void> {
  const { models, userIdByEmail, now } = context;
  const id = (email: string) => userIdByEmail[email];

  const columns = buildColumns([
    { key: 'backlog', title: 'Backlog', order: 'a0', columnKind: 'workflow' },
    { key: 'sprint', title: 'Sprint', order: 'b0', columnKind: 'workflow' },
    { key: 'todo', title: 'Por hacer', order: 'c0', columnKind: 'workflow' },
    { key: 'doing', title: 'En curso', order: 'd0', columnKind: 'workflow' },
    {
      key: 'review',
      title: 'En revisión',
      order: 'e0',
      columnKind: 'workflow',
    },
    { key: 'done', title: 'Hecho', order: 'f0', columnKind: 'done' },
  ]);

  const sprintId = new Types.ObjectId();
  const sprintStart = activeSprintStart(now);

  const board = await models.boardModel.create({
    title: 'VetCare · Portal de citas',
    slug: DEMO_BOARD_SLUGS[0],
    description:
      'Portal para que los clientes de una clínica veterinaria pidan cita, consulten el historial de su mascota y paguen online. Equipo de 5 personas, sprints de 2 semanas.',
    owner: id(ADMIN),
    members: [
      { user: id(ADMIN), role: BoardRole.OWNER },
      { user: id(PRO), role: BoardRole.ADMIN },
      { user: id(EVA), role: BoardRole.EDITOR },
      { user: id(LEO), role: BoardRole.EDITOR },
      { user: id(NOA), role: BoardRole.EDITOR },
      { user: id(TEO), role: BoardRole.EDITOR },
      { user: id(FREE), role: BoardRole.VIEWER },
    ],
    columns: columns.documents,
    sprintsEnabled: true,
    sprints: [
      {
        _id: sprintId,
        name: 'Sprint 7 · Recordatorios y pagos',
        startedAt: sprintStart,
        plannedEndAt: daysFrom(sprintStart, SPRINT_LENGTH_DAYS - 1, 17),
        objective:
          'Que el cliente reciba recordatorios de su cita y pueda pagar la consulta online.',
      },
    ],
    activeSprintId: sprintId,
    closedSprintRecords: buildClosedSprintRecords({
      now,
      columnIdByKey: columns.idByKey,
      columnTitleByKey: columns.titleByKey,
      assigneeRotation: [id(EVA), id(LEO), id(NOA), id(TEO), id(ADMIN)],
    }),
  });

  await insertTasksForBoard({
    taskModel: models.taskModel,
    boardObjectId: board._id,
    columnIdByKey: columns.idByKey,
    userIdByEmail,
    activeSprintId: sprintId,
    now,
    taskDefinitions: [
      {
        title: 'Chat con la clínica',
        column: 'backlog',
        order: 'a0',
        priority: TaskPriority.MEDIUM,
        assigneeEmails: [],
        labels: [L.frontend, L.backend],
        votes: [
          { email: EVA, value: 5 },
          { email: LEO, value: 8 },
          { email: NOA, value: 5 },
        ],
        description: [
          'Los clientes quieren preguntar dudas rápidas sin llamar.',
          '',
          '**Planning poker en curso:** tres personas ya han votado. Los votos son anónimos y la estimación final es la media redondeada a la escala de Fibonacci.',
          '',
          '> Abre **Planificación** y añade tu voto.',
        ].join('\n'),
      },
      {
        title: 'Integración con Google Calendar',
        column: 'backlog',
        order: 'a1',
        priority: TaskPriority.LOW,
        storyPoints: 5,
        assigneeEmails: [],
        labels: [L.backend],
      },
      {
        title: 'Investigar app móvil nativa',
        column: 'backlog',
        order: 'a2',
        priority: TaskPriority.LOW,
        storyPoints: 13,
        assigneeEmails: [EVA],
        labels: [L.ux],
        description:
          '13 puntos: demasiado grande para un sprint. **Hay que dividirla** antes de planificarla.',
      },
      {
        title: 'Recordatorio por SMS 2 h antes',
        column: 'sprint',
        order: 'b0',
        priority: TaskPriority.HIGH,
        storyPoints: 5,
        assigneeEmails: [LEO],
        labels: [L.backend],
        inActiveSprint: true,
      },
      {
        title: 'Pantalla de pago en móvil',
        column: 'sprint',
        order: 'b1',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [EVA],
        labels: [L.frontend, L.ux],
        inActiveSprint: true,
      },
      {
        title: 'Recordatorio por email 24 h antes',
        column: 'todo',
        order: 'c0',
        priority: TaskPriority.HIGH,
        storyPoints: 8,
        assigneeEmails: [LEO, EVA],
        labels: [L.backend, L.frontend],
        dueDate: daysFrom(now, 4, 15),
        inActiveSprint: true,
        description: [
          '## Objetivo',
          'Reducir las citas perdidas avisando al cliente **24 horas antes**.',
          '',
          '## Criterios de aceptación',
          '- El email incluye mascota, veterinario, fecha y dirección',
          '- Enlace para **cancelar o cambiar** la cita',
          '- No se envía si la cita ya está cancelada',
          '',
          '## Notas técnicas',
          'Tarea programada cada 15 min que busca citas en la ventana `[+24h, +24h15m]` y las mete en la cola de envíos.',
          '',
          '- Mascota: `appointments.petId`',
          '- Veterinario: `appointments.vetId`',
        ].join('\n'),
        checklist: [
          { text: 'Plantilla aprobada por la clínica', checked: true },
          { text: 'Consulta de citas en la ventana de 24 h', checked: true },
          { text: 'Tarea programada', checked: false },
          { text: 'Enlace para cancelar la cita', checked: false },
          { text: 'Tests de integración', checked: false },
        ],
        links: [
          {
            url: 'https://docs.nestjs.com/techniques/task-scheduling',
            title: 'NestJS · Task scheduling',
          },
          {
            url: 'https://www.mongodb.com/docs/manual/core/index-ttl/',
            title: 'MongoDB · Índices TTL',
          },
        ],
      },
      {
        title: 'Tests e2e del flujo de pago',
        column: 'todo',
        order: 'c1',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [NOA],
        labels: [L.qa],
        inActiveSprint: true,
      },
      {
        title: 'Pago de la consulta con Stripe',
        column: 'doing',
        order: 'd0',
        priority: TaskPriority.URGENT,
        storyPoints: 13,
        assigneeEmails: [LEO, TEO],
        labels: [L.pagos, L.backend],
        dueDate: daysFrom(now, 2, 17),
        inActiveSprint: true,
        description:
          'Checkout de Stripe para pagar la consulta al reservar. El plan se confirma **solo** cuando llega el webhook firmado.',
        checklist: [
          { text: 'Productos y precios en Stripe', checked: true },
          { text: 'Sesión de checkout', checked: true },
          { text: 'Página de pago correcto', checked: true },
          { text: 'Webhook con verificación de firma', checked: false },
        ],
        links: [
          {
            url: 'https://docs.stripe.com/payments/checkout',
            title: 'Stripe Checkout',
          },
        ],
      },
      {
        title: 'Bug: hora errónea tras el cambio de horario',
        column: 'doing',
        order: 'd1',
        priority: TaskPriority.HIGH,
        storyPoints: 3,
        assigneeEmails: [EVA],
        labels: [L.bug, L.frontend],
        dueDate: daysFrom(now, -1, 12),
        inActiveSprint: true,
        description:
          'Las citas de la semana del cambio de hora se muestran una hora antes. Guardar en UTC y convertir solo al pintar.',
      },
      {
        title: 'Plantilla del email de recordatorio',
        column: 'review',
        order: 'e0',
        priority: TaskPriority.MEDIUM,
        storyPoints: 2,
        assigneeEmails: [EVA, NOA],
        labels: [L.ux, L.frontend],
        inActiveSprint: true,
      },
      {
        title: 'Webhook de pagos con verificación de firma',
        column: 'review',
        order: 'e1',
        priority: TaskPriority.HIGH,
        storyPoints: 5,
        assigneeEmails: [LEO],
        labels: [L.pagos, L.backend],
        inActiveSprint: true,
      },
      {
        title: 'Modelo de datos de recordatorios',
        column: 'done',
        order: 'f0',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [LEO],
        labels: [L.backend],
        inActiveSprint: true,
      },
      {
        title: 'Cola de envíos con reintentos',
        column: 'done',
        order: 'f1',
        priority: TaskPriority.HIGH,
        storyPoints: 5,
        assigneeEmails: [TEO],
        labels: [L.infra, L.backend],
        inActiveSprint: true,
      },
      {
        title: 'Diseño del recibo de pago',
        column: 'done',
        order: 'f2',
        priority: TaskPriority.LOW,
        storyPoints: 2,
        assigneeEmails: [EVA],
        labels: [L.ux],
        inActiveSprint: true,
      },
    ],
  });

  await insertActivity({
    activityModel: models.activityModel,
    boardObjectId: board._id,
    userIdByEmail,
    now,
    entries: [
      {
        email: ADMIN,
        entityType: 'sprint',
        action: 'sprint.created',
        message: 'Inició el sprint «Sprint 7 · Recordatorios y pagos».',
        minutesAgo: 5 * 24 * 60,
      },
      {
        email: TEO,
        entityType: 'task',
        action: 'task.moved',
        message: 'Movió «Cola de envíos con reintentos» a Hecho.',
        minutesAgo: 2 * 24 * 60,
      },
      {
        email: EVA,
        entityType: 'task',
        action: 'task.moved',
        message: 'Movió «Plantilla del email de recordatorio» a En revisión.',
        minutesAgo: 26 * 60,
      },
      {
        email: LEO,
        entityType: 'task',
        action: 'task.updated',
        message:
          'Completó un punto del checklist en «Pago de la consulta con Stripe».',
        minutesAgo: 5 * 60,
      },
      {
        email: NOA,
        entityType: 'task',
        action: 'task.storypoints.voted',
        message: 'Votó story points en «Chat con la clínica».',
        minutesAgo: 3 * 60,
      },
      {
        email: EVA,
        entityType: 'task',
        action: 'task.moved',
        message:
          'Movió «Bug: hora errónea tras el cambio de horario» a En curso.',
        minutesAgo: 90,
      },
    ],
  });
}

// Tablero guiado: cada tarjeta explica una funcion y como probarla
export async function seedTourBoard(context: SeedContext): Promise<void> {
  const { models, userIdByEmail, now } = context;
  const id = (email: string) => userIdByEmail[email];

  const columns = buildColumns([
    { key: 'basics', title: 'Lo básico', order: 'a0', columnKind: 'workflow' },
    { key: 'team', title: 'En equipo', order: 'b0', columnKind: 'workflow' },
    { key: 'plan', title: 'Planifica', order: 'c0', columnKind: 'workflow' },
    { key: 'more', title: 'Y además', order: 'd0', columnKind: 'workflow' },
    { key: 'done', title: 'Hecho', order: 'e0', columnKind: 'done' },
  ]);

  const board = await models.boardModel.create({
    title: 'Empieza aquí · Tour de Geckard',
    slug: DEMO_BOARD_SLUGS[2],
    description:
      'Cada tarjeta es una función de Geckard. Ábrela, sigue los pasos y muévela a Hecho.',
    owner: id(PRO),
    members: [
      { user: id(PRO), role: BoardRole.OWNER },
      { user: id(EVA), role: BoardRole.EDITOR },
      { user: id(NOA), role: BoardRole.VIEWER },
    ],
    columns: columns.documents,
    sprintsEnabled: false,
    sprints: [],
    closedSprintRecords: [],
  });

  await insertTasksForBoard({
    taskModel: models.taskModel,
    boardObjectId: board._id,
    columnIdByKey: columns.idByKey,
    userIdByEmail,
    now,
    taskDefinitions: [
      {
        title: '1 · Arrástrame a «Hecho»',
        column: 'basics',
        order: 'a0',
        priority: TaskPriority.HIGH,
        storyPoints: 1,
        assigneeEmails: [PRO],
        labels: [L.tour],
        description: [
          'Las tarjetas se mueven con **drag and drop** entre columnas y dentro de cada una.',
          '',
          '- En el móvil: mantén pulsado un momento y arrastra',
          '- El orden se guarda al instante (ordenación fraccional: solo se actualiza la tarjeta movida)',
          '- También puedes reordenar las columnas',
        ].join('\n'),
        checklist: [
          { text: 'Mover esta tarjeta a «Hecho»', checked: false },
          { text: 'Reordenar dentro de una columna', checked: false },
          { text: 'Probarlo en el móvil', checked: false },
        ],
      },
      {
        title: '2 · Ábreme: Markdown, checklist y enlaces',
        column: 'basics',
        order: 'a1',
        priority: TaskPriority.MEDIUM,
        storyPoints: 2,
        assigneeEmails: [PRO],
        labels: [L.tour, L.docs],
        dueDate: daysFrom(now, 3, 17),
        description: [
          'La descripción admite **Markdown**:',
          '',
          '- **negrita**, *cursiva* y `código`',
          '- listas y [enlaces](https://github.com/Ariadna5D/Geckard_Kanban)',
          '',
          'Mira también las otras secciones del panel:',
          '',
          '- **Etiquetas**: clasificar',
          '- **Planificación**: prioridad, fecha límite y puntos',
          '- **Personas**: asignar',
          '',
          'Pulsa **Editar** para ver el texto original.',
        ].join('\n'),
        checklist: [
          { text: 'Leer la descripción', checked: true },
          { text: 'Marcar este punto', checked: false },
          { text: 'Añadir un punto nuevo (Enter)', checked: false },
        ],
        links: [
          {
            url: 'https://github.com/Ariadna5D/Geckard_Kanban',
            title: 'Código de Geckard en GitHub',
          },
        ],
      },
      {
        title: '4 · Vota los story points',
        column: 'team',
        order: 'b0',
        priority: TaskPriority.MEDIUM,
        assigneeEmails: [],
        labels: [L.tour],
        votes: [
          { email: EVA, value: 3 },
          { email: NOA, value: 5 },
        ],
        description: [
          '**Planning poker** integrado: cada miembro vota en la escala de Fibonacci (1, 2, 3, 5, 8, 13).',
          '',
          '- Los votos son **anónimos**',
          '- La estimación es la media, ajustada a la escala',
          '- Ya han votado dos personas: abre **Planificación** y vota tú',
        ].join('\n'),
      },
      {
        title: '3 · Atajos de teclado',
        column: 'basics',
        order: 'a2',
        priority: TaskPriority.LOW,
        storyPoints: 1,
        assigneeEmails: [],
        labels: [L.tour],
        description: [
          '- `Enter`: abrir la tarjeta enfocada',
          '- `Espacio`: asignarte o quitarte',
          '- `Ctrl/Cmd + Enter`: guardar en el detalle',
          '- `Esc`: cancelar una edición',
          '',
          'La lista completa está en ⚙️ → **Atajos de teclado**.',
        ].join('\n'),
      },
      {
        title: '7 · Filtra y ordena',
        column: 'plan',
        order: 'c0',
        priority: TaskPriority.LOW,
        storyPoints: 2,
        assigneeEmails: [],
        labels: [L.tour],
        description:
          'En el tablero **VetCare**, usa **Filtro** (prioridad, etiquetas y búsqueda por título) y **Ordenar** en la barra superior. Prueba a ver solo los `bug` de prioridad alta.',
      },
      {
        title: '5 · Invita a alguien y prueba los roles',
        column: 'team',
        order: 'b1',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [PRO, EVA],
        labels: [L.tour],
        description: [
          'Cada tablero tiene sus propios permisos:',
          '',
          '- **Propietario**: todo, incluido borrar el tablero',
          '- **Admin**: gestionar miembros y la configuración',
          '- **Editor**: crear, editar y mover tarjetas y columnas',
          '- **Viewer**: solo ver',
          '',
          'Pulsa **Invitar** o ve a ⚙️ → **Lista de participantes**. En el backend lo controla CASL con políticas por tablero.',
        ].join('\n'),
      },
      {
        title: '6 · Mira la campana 🔔',
        column: 'team',
        order: 'b2',
        priority: TaskPriority.HIGH,
        storyPoints: 1,
        assigneeEmails: [PRO],
        labels: [L.tour],
        description:
          'Eva te ha invitado a otro tablero. Las invitaciones llegan **en tiempo real por WebSocket**. Acéptala y el tablero aparecerá en tu inicio.',
      },
      {
        title: '8 · Sprints y dashboard',
        column: 'plan',
        order: 'c1',
        priority: TaskPriority.HIGH,
        storyPoints: 5,
        assigneeEmails: [],
        labels: [L.tour],
        description: [
          'Ve al tablero **VetCare · Portal de citas**:',
          '',
          '1. En el desplegable **Vista**, elige un sprint cerrado para ver su resumen: porcentaje completado, ritmo diario, puntos y etiquetas',
          '2. O **cierra el sprint activo** y mira cómo se genera su resumen al momento',
        ].join('\n'),
      },
      {
        title: '9 · Planes y pagos con Stripe (modo test)',
        column: 'more',
        order: 'd0',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [],
        labels: [L.tour, L.pagos],
        description: [
          'En **Comprar plan** puedes pasar a Team. Es Stripe en **modo test**: no se cobra nada.',
          '',
          '- Tarjeta: `4242 4242 4242 4242`',
          '- Fecha: cualquiera futura · CVC: cualquiera',
          '',
          'El plan cambia cuando el backend recibe el webhook firmado de Stripe.',
        ].join('\n'),
      },
      {
        title: '10 · Historial y archivado',
        column: 'more',
        order: 'd1',
        priority: TaskPriority.LOW,
        storyPoints: 1,
        assigneeEmails: [],
        labels: [L.tour],
        description:
          'En ⚙️ → **Actividad del tablero** se registra cada cambio. Las tarjetas y columnas se **archivan** antes de borrarse, y se pueden restaurar desde ⚙️.',
      },
      {
        title: 'Entrar sin registrarte',
        column: 'done',
        order: 'e0',
        priority: TaskPriority.LOW,
        storyPoints: 1,
        assigneeEmails: [PRO],
        labels: [L.tour],
        description:
          'Ya está 🎉 Los datos de la demo se reinician cada hora: rompe lo que quieras.',
      },
    ],
  });
}

// Tablero ajeno con una invitacion pendiente: demuestra las notificaciones
export async function seedInviteBoard(context: SeedContext): Promise<void> {
  const { models, userIdByEmail, now } = context;
  const id = (email: string) => userIdByEmail[email];

  const columns = buildColumns([
    { key: 'todo', title: 'Por hacer', order: 'a0', columnKind: 'workflow' },
    { key: 'doing', title: 'En curso', order: 'b0', columnKind: 'workflow' },
    { key: 'done', title: 'Hecho', order: 'c0', columnKind: 'done' },
  ]);

  const title = 'Web corporativa · Rediseño';
  const board = await models.boardModel.create({
    title,
    slug: DEMO_BOARD_SLUGS[3],
    description:
      'Nueva web de la clínica: más rápida, accesible y con reserva directa.',
    owner: id(EVA),
    members: [
      { user: id(EVA), role: BoardRole.OWNER },
      { user: id(NOA), role: BoardRole.EDITOR },
    ],
    columns: columns.documents,
    sprintsEnabled: false,
    sprints: [],
    closedSprintRecords: [],
  });

  await insertTasksForBoard({
    taskModel: models.taskModel,
    boardObjectId: board._id,
    columnIdByKey: columns.idByKey,
    userIdByEmail,
    now,
    taskDefinitions: [
      {
        title: 'Auditoría de accesibilidad',
        column: 'doing',
        order: 'b0',
        priority: TaskPriority.HIGH,
        storyPoints: 5,
        assigneeEmails: [NOA],
        labels: [L.qa, L.ux],
      },
      {
        title: 'Nueva página de servicios',
        column: 'todo',
        order: 'a0',
        priority: TaskPriority.MEDIUM,
        storyPoints: 3,
        assigneeEmails: [EVA],
        labels: [L.frontend],
      },
      {
        title: 'Optimizar imágenes',
        column: 'done',
        order: 'c0',
        priority: TaskPriority.LOW,
        storyPoints: 2,
        assigneeEmails: [EVA],
        labels: [L.frontend],
      },
    ],
  });

  await models.notificationModel.create({
    recipientUserId: id(PRO),
    actorUserId: id(EVA),
    actorEmail: EVA,
    type: 'board_invite',
    status: 'pending',
    isRead: false,
    title: 'Invitación a tablero',
    message: `Te han invitado al tablero «${title}» como editor.`,
    boardInvite: {
      boardId: board._id,
      boardTitle: title,
      boardSlug: DEMO_BOARD_SLUGS[3],
      role: BoardRole.EDITOR,
    },
    createdAt: new Date(now.getTime() - 12 * 60 * 1000),
  });
}

// Tablero sencillo de la cuenta Free
export async function seedFreeBoard(context: SeedContext): Promise<void> {
  const { models, userIdByEmail, now } = context;
  const id = (email: string) => userIdByEmail[email];

  const columns = buildColumns([
    { key: 'todo', title: 'Por hacer', order: 'a0', columnKind: 'workflow' },
    { key: 'doing', title: 'En curso', order: 'b0', columnKind: 'workflow' },
    { key: 'done', title: 'Hecho', order: 'c0', columnKind: 'done' },
  ]);

  const board = await models.boardModel.create({
    title: 'Mi primer tablero',
    slug: DEMO_BOARD_SLUGS[1],
    description: 'Tablero sencillo de la cuenta con plan Free.',
    owner: id(FREE),
    members: [{ user: id(FREE), role: BoardRole.OWNER }],
    columns: columns.documents,
    sprintsEnabled: false,
    sprints: [],
    closedSprintRecords: [],
  });

  await insertTasksForBoard({
    taskModel: models.taskModel,
    boardObjectId: board._id,
    columnIdByKey: columns.idByKey,
    userIdByEmail,
    now,
    taskDefinitions: [
      {
        title: 'Crear mi primer tablero',
        column: 'done',
        order: 'c0',
        priority: TaskPriority.LOW,
        storyPoints: 1,
        assigneeEmails: [FREE],
        labels: [L.docs],
      },
    ],
  });
}
