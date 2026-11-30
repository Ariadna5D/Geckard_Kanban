import { Types } from 'mongoose';
import type { TaskLabelColor } from '../tasks/schemas/task.schema';

type SeedLabel = { name: string; color: TaskLabelColor };

export const SPRINT_LENGTH_DAYS = 14;

// El sprint activo empezo hace 5 dias: la demo siempre parece reciente
export function activeSprintStart(now: Date): Date {
  return daysFrom(now, -5, 9);
}

export function daysFrom(base: Date, days: number, hourUtc = 10): Date {
  const result = new Date(base);
  result.setUTCDate(result.getUTCDate() + days);
  result.setUTCHours(hourUtc, 0, 0, 0);
  return result;
}

const LABELS: Record<string, SeedLabel> = {
  frontend: { name: 'frontend', color: 'blue' },
  backend: { name: 'backend', color: 'green' },
  ux: { name: 'ux', color: 'purple' },
  bug: { name: 'bug', color: 'red' },
  infra: { name: 'infra', color: 'orange' },
  qa: { name: 'qa', color: 'yellow' },
  docs: { name: 'docs', color: 'gray' },
  pagos: { name: 'pagos', color: 'sky' },
};

type ClosedSprintDefinition = {
  name: string;
  objective: string;
  completedRatio: number;
  pointsOffset: number;
  labels: SeedLabel[];
  titles: string[];
};

// Del mas antiguo al mas reciente
const CLOSED_SPRINTS: ClosedSprintDefinition[] = [
  {
    name: 'Sprint 1 · Cimientos',
    objective: 'Repositorio, entorno con Docker y despliegue continuo.',
    completedRatio: 0.6,
    pointsOffset: 1,
    labels: [LABELS.infra, LABELS.backend, LABELS.docs],
    titles: [
      'Configurar monorepo y linters',
      'Docker Compose de desarrollo',
      'Pipeline de CI con tests',
      'Esquema inicial de base de datos',
      'Documentar arranque en local',
      'Variables de entorno por entorno',
    ],
  },
  {
    name: 'Sprint 2 · Diseño',
    objective: 'Sistema de diseño y prototipo navegable del portal.',
    completedRatio: 0.68,
    pointsOffset: 2,
    labels: [LABELS.ux, LABELS.frontend, LABELS.docs],
    titles: [
      'Guía de estilos y paleta',
      'Prototipo del flujo de cita',
      'Componentes base: botones y formularios',
      'Test de usabilidad con 5 clientes',
      'Diseño responsive del calendario',
      'Iconografía de especies',
    ],
  },
  {
    name: 'Sprint 3 · Cuentas',
    objective: 'Registro, login y perfil de cliente con sus mascotas.',
    completedRatio: 0.64,
    pointsOffset: 3,
    labels: [LABELS.backend, LABELS.frontend, LABELS.qa, LABELS.bug],
    titles: [
      'Registro con verificación de email',
      'Login con JWT y refresco de sesión',
      'Ficha de mascota con foto',
      'Recuperar contraseña',
      'Tests e2e de registro',
      'Bug: sesión caducada sin aviso',
    ],
  },
  {
    name: 'Sprint 4 · Agenda',
    objective: 'Calendario de huecos libres por veterinario.',
    completedRatio: 0.73,
    pointsOffset: 4,
    labels: [LABELS.backend, LABELS.frontend, LABELS.bug],
    titles: [
      'API de huecos disponibles',
      'Vista semanal del calendario',
      'Bloquear festivos y vacaciones',
      'Bug: doble reserva en el mismo hueco',
      'Filtro por veterinario',
      'Caché de disponibilidad',
    ],
  },
  {
    name: 'Sprint 5 · Reservas',
    objective: 'Pedir, cambiar y cancelar citas desde el móvil.',
    completedRatio: 0.7,
    pointsOffset: 2,
    labels: [LABELS.frontend, LABELS.backend, LABELS.qa],
    titles: [
      'Flujo de reserva en 3 pasos',
      'Cancelar cita hasta 24 h antes',
      'Reprogramar cita',
      'Confirmación por email',
      'Pruebas en móvil táctil',
      'Accesibilidad del formulario',
    ],
  },
  {
    name: 'Sprint 6 · Historial',
    objective: 'Historial clínico y vacunas visibles para el cliente.',
    completedRatio: 0.8,
    pointsOffset: 3,
    labels: [LABELS.backend, LABELS.ux, LABELS.docs, LABELS.qa],
    titles: [
      'Historial clínico por mascota',
      'Calendario de vacunas',
      'Exportar historial a PDF',
      'Permisos: solo el dueño ve la ficha',
      'Auditoría de accesos',
      'Manual de uso para recepción',
    ],
  },
];

const SHARED_TITLES = [
  'Revisión de código pendiente',
  'Refactor de servicios compartidos',
  'Mejorar mensajes de error',
  'Subir cobertura de tests',
  'Optimizar consultas lentas',
  'Actualizar dependencias',
  'Pulir estados vacíos',
  'Revisar textos con recepción',
  'Monitorizar errores en producción',
  'Limpiar deuda técnica',
  'Corregir alineación en tablet',
  'Revisar rendimiento en móvil',
  'Traducir mensajes de validación',
  'Añadir logs de auditoría',
];

const BASE_LABELS = [
  LABELS.frontend,
  LABELS.backend,
  LABELS.ux,
  LABELS.qa,
  LABELS.bug,
  LABELS.docs,
];

export function buildClosedSprintRecords(options: {
  now: Date;
  columnIdByKey: Record<string, Types.ObjectId>;
  columnTitleByKey: Record<string, string>;
  assigneeRotation: Types.ObjectId[];
}): Record<string, unknown>[] {
  const { now, columnIdByKey, columnTitleByKey, assigneeRotation } = options;
  const pointsPattern = [1, 2, 3, 5, 8, 13] as const;
  const pendingKeys = ['review', 'doing', 'todo', 'sprint', 'backlog'];
  const firstStart = daysFrom(
    activeSprintStart(now),
    -SPRINT_LENGTH_DAYS * CLOSED_SPRINTS.length,
    9,
  );

  return CLOSED_SPRINTS.map((sprint, sprintIndex) => {
    const startedAt = daysFrom(firstStart, SPRINT_LENGTH_DAYS * sprintIndex, 9);
    const plannedEndAt = daysFrom(startedAt, SPRINT_LENGTH_DAYS - 1, 17);
    const closedAt = daysFrom(startedAt, SPRINT_LENGTH_DAYS, 8);

    const titles = [
      ...sprint.titles,
      ...SHARED_TITLES.slice(sprintIndex, sprintIndex + 10 + (sprintIndex % 4)),
    ];
    const completedCount = Math.floor(titles.length * sprint.completedRatio);

    const taskSnapshots = titles.map((title, taskIndex) => {
      const wasCompleted = taskIndex < completedCount;
      const normalized = taskIndex + sprintIndex;
      const points =
        pointsPattern[(taskIndex + sprint.pointsOffset) % pointsPattern.length];

      // Reparte los cierres por los dias laborables del sprint
      const taskDate = daysFrom(startedAt, (normalized * 3) % 12, 9);
      taskDate.setUTCHours(9 + (taskIndex % 8), 20, 0, 0);

      const labels: SeedLabel[] = [
        sprint.labels[taskIndex % sprint.labels.length],
      ];
      if (normalized % 3 === 0) {
        const extra = BASE_LABELS[normalized % BASE_LABELS.length];
        if (extra.name !== labels[0].name) labels.push(extra);
      }

      const pendingKey = pendingKeys[normalized % pendingKeys.length];
      const columnKey = wasCompleted ? 'done' : pendingKey;

      return {
        taskId: new Types.ObjectId(),
        title,
        columnId: columnIdByKey[columnKey],
        columnTitleAtClose: columnTitleByKey[columnKey],
        wasCompleted,
        storyPointsWhenDone: wasCompleted ? points : undefined,
        taskUpdatedAtAtClose: taskDate,
        assigneeIdsAtClose: [
          assigneeRotation[taskIndex % assigneeRotation.length],
        ],
        labelsAtClose: labels,
      };
    });

    return {
      sprintId: new Types.ObjectId(),
      sprintName: sprint.name,
      objective: sprint.objective,
      closedAt,
      startedAt,
      plannedEndAt,
      taskSnapshots,
    };
  });
}
