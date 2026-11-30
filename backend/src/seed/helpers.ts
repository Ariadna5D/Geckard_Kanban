import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { Board } from '../boards/schemas/board.schema';
import { Notification } from '../notifications/schemas/notification.schema';
import {
  Task,
  TaskLabelColor,
  TaskPriority,
} from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';
import { DEMO_BOARD_SLUGS, DEMO_PASSWORD_PLAIN, DEMO_USERS } from './constants';

export type ColumnTemplate = {
  title: string;
  order: string;
  columnKind: 'workflow' | 'done' | 'archived';
};

export function buildEmptyColumns(
  templates: ColumnTemplate[],
): { columnId: Types.ObjectId; document: Record<string, unknown> }[] {
  // Crea columnas vacias con id fijo para luego enlazar tareas
  const rows: {
    columnId: Types.ObjectId;
    document: Record<string, unknown>;
  }[] = [];
  for (let index = 0; index < templates.length; index++) {
    const template = templates[index];
    const columnId = new Types.ObjectId();
    rows.push({
      columnId,
      document: {
        _id: columnId,
        title: template.title,
        order: template.order,
        columnKind: template.columnKind,
        tasks: [] as Types.ObjectId[],
      },
    });
  }
  return rows;
}

export function findColumnIdByTitle(
  columns: { columnId: Types.ObjectId; document: Record<string, unknown> }[],
  title: string,
): Types.ObjectId {
  // Busca columna por titulo exacto dentro del tablero demo
  for (let index = 0; index < columns.length; index++) {
    const column = columns[index];
    if (column.document['title'] === title) {
      return column.columnId;
    }
  }
  throw new Error(`Columna no encontrada: ${title}`);
}

// Deja las cuentas demo como recien creadas: borra los tableros del seed,
// cualquier tablero creado por una cuenta demo y sus notificaciones
export async function removePreviousDemoData(models: {
  boardModel: Model<Board>;
  taskModel: Model<Task>;
  userModel: Model<User>;
  notificationModel: Model<Notification>;
}): Promise<void> {
  const { boardModel, taskModel, userModel, notificationModel } = models;

  const demoEmails = DEMO_USERS.map((demoUser) => demoUser.email);
  const demoUsers = await userModel
    .find({ email: { $in: demoEmails } })
    .select('_id')
    .lean()
    .exec();
  const demoUserIds = demoUsers.map((demoUser) => demoUser._id);

  const boardsToRemove = await boardModel
    .find({
      $or: [
        { slug: { $in: [...DEMO_BOARD_SLUGS] } },
        { owner: { $in: demoUserIds } },
      ],
    })
    .select('_id')
    .lean()
    .exec();
  const boardObjectIds = boardsToRemove.map((board) => board._id);

  await notificationModel
    .deleteMany({
      $or: [
        { boardId: { $in: boardObjectIds } },
        { recipientUserId: { $in: demoUserIds } },
      ],
    })
    .exec();

  if (boardObjectIds.length === 0) return;

  // Primero borra tareas hijas y despues tableros para mantener limpieza
  await taskModel.deleteMany({ boardId: { $in: boardObjectIds } }).exec();
  await boardModel.deleteMany({ _id: { $in: boardObjectIds } }).exec();
}

// El admin no usa la contraseña demo pública.
// Sin SEED_ADMIN_PASSWORD queda con una aleatoria que nadie conoce.
function resolveAdminPassword(): string {
  const fromEnv = process.env.SEED_ADMIN_PASSWORD;
  if (fromEnv !== undefined && fromEnv.length >= 12) {
    return fromEnv;
  }
  return randomBytes(24).toString('base64url');
}

export async function upsertDemoUsers(
  userModel: Model<User>,
): Promise<Record<string, Types.ObjectId>> {
  const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD_PLAIN, 10);
  const adminPasswordHash = await bcrypt.hash(resolveAdminPassword(), 10);
  const userIdByEmail: Record<string, Types.ObjectId> = {};

  for (const definition of DEMO_USERS) {
    const passwordHash =
      definition.role === 'admin' ? adminPasswordHash : demoPasswordHash;
    // Upsert por email para que el seed sea idempotente
    const updated = await userModel.findOneAndUpdate(
      { email: definition.email },
      {
        $set: {
          username: definition.username,
          email: definition.email,
          passwordHash,
          role: definition.role,
          userPlan: definition.userPlan,
          bio: 'Cuenta demo generada automáticamente para el TFG.',
          avatarUrl: '',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    if (!updated?._id) {
      throw new Error(`No se pudo upsert usuario: ${definition.email}`);
    }
    userIdByEmail[definition.email] = updated._id;
  }

  return userIdByEmail;
}

export type TaskSeedDefinition = {
  title: string;
  columnTitle: string;
  order: string;
  priority?: TaskPriority;
  storyPoints?: number;
  assigneeEmails: string[];
  labels: { name: string; color: TaskLabelColor }[];
};

export async function insertTasksForBoard(options: {
  taskModel: Model<Task>;
  boardObjectId: Types.ObjectId;
  columnIdByTitle: Record<string, Types.ObjectId>;
  userIdByEmail: Record<string, Types.ObjectId>;
  taskDefinitions: TaskSeedDefinition[];
}): Promise<void> {
  const {
    taskModel,
    boardObjectId,
    columnIdByTitle,
    taskDefinitions,
    userIdByEmail,
  } = options;

  for (const row of taskDefinitions) {
    // Convierte emails de asignados en objectid reales de usuario
    const assigneeIds: Types.ObjectId[] = [];
    for (let index = 0; index < row.assigneeEmails.length; index++) {
      const assigneeEmail = row.assigneeEmails[index];
      const assigneeId = userIdByEmail[assigneeEmail];
      if (assigneeId) {
        assigneeIds.push(assigneeId);
      }
    }

    await taskModel.create({
      title: row.title,
      description: '',
      boardId: boardObjectId,
      columnId: columnIdByTitle[row.columnTitle],
      order: row.order,
      priority: row.priority ?? TaskPriority.MEDIUM,
      storyPoints: row.storyPoints,
      labels: row.labels,
      assigneeIds,
      links: [],
      checklist: [],
    });
  }
}
