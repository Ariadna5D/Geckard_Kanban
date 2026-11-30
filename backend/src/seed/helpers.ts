import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { Board } from '../boards/schemas/board.schema';
import {
  BoardActivityEntityType,
  BoardActivityLog,
} from '../boards/schemas/board-activity-log.schema';
import { Notification } from '../notifications/schemas/notification.schema';
import {
  STORY_POINT_SCALE,
  StoryPointValue,
  Task,
  TaskLabelColor,
  TaskPriority,
} from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';
import { DEMO_BOARD_SLUGS, DEMO_PASSWORD_PLAIN, DEMO_USERS } from './constants';

export type SeedModels = {
  boardModel: Model<Board>;
  taskModel: Model<Task>;
  userModel: Model<User>;
  notificationModel: Model<Notification>;
  activityModel: Model<BoardActivityLog>;
};

export type ColumnTemplate = {
  key: string;
  title: string;
  order: string;
  columnKind: 'workflow' | 'done' | 'archived';
};

export type SeedColumns = {
  documents: Record<string, unknown>[];
  idByKey: Record<string, Types.ObjectId>;
  titleByKey: Record<string, string>;
};

export function buildColumns(templates: ColumnTemplate[]): SeedColumns {
  const result: SeedColumns = { documents: [], idByKey: {}, titleByKey: {} };
  for (const template of templates) {
    const columnId = new Types.ObjectId();
    result.documents.push({
      _id: columnId,
      title: template.title,
      order: template.order,
      columnKind: template.columnKind,
      tasks: [] as Types.ObjectId[],
    });
    result.idByKey[template.key] = columnId;
    result.titleByKey[template.key] = template.title;
  }
  return result;
}

// Deja las cuentas demo como recien creadas: borra los tableros del seed,
// cualquier tablero creado por una cuenta demo, su actividad y notificaciones
export async function removePreviousDemoData(
  models: SeedModels,
): Promise<void> {
  const { boardModel, taskModel, userModel, notificationModel, activityModel } =
    models;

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
        { 'boardInvite.boardId': { $in: boardObjectIds } },
        { recipientUserId: { $in: demoUserIds } },
      ],
    })
    .exec();

  if (boardObjectIds.length === 0) return;

  await activityModel.deleteMany({ boardId: { $in: boardObjectIds } }).exec();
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
          bio: definition.bio,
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
  column: string;
  order: string;
  priority?: TaskPriority;
  storyPoints?: StoryPointValue;
  assigneeEmails: string[];
  labels: { name: string; color: TaskLabelColor }[];
  description?: string;
  checklist?: { text: string; checked: boolean }[];
  links?: { url: string; title?: string }[];
  dueDate?: Date;
  inActiveSprint?: boolean;
  votes?: { email: string; value: StoryPointValue }[];
};

function nearestStoryPoint(values: number[]): StoryPointValue {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  let best: StoryPointValue = STORY_POINT_SCALE[0];
  for (const candidate of STORY_POINT_SCALE) {
    if (Math.abs(candidate - mean) < Math.abs(best - mean)) best = candidate;
  }
  return best;
}

export async function insertTasksForBoard(options: {
  taskModel: Model<Task>;
  boardObjectId: Types.ObjectId;
  columnIdByKey: Record<string, Types.ObjectId>;
  userIdByEmail: Record<string, Types.ObjectId>;
  activeSprintId?: Types.ObjectId;
  now: Date;
  taskDefinitions: TaskSeedDefinition[];
}): Promise<Record<string, Types.ObjectId>> {
  const {
    taskModel,
    boardObjectId,
    columnIdByKey,
    userIdByEmail,
    activeSprintId,
    now,
    taskDefinitions,
  } = options;
  const taskIdByTitle: Record<string, Types.ObjectId> = {};

  for (const row of taskDefinitions) {
    const columnId = columnIdByKey[row.column];
    if (columnId === undefined) {
      throw new Error(`Columna no encontrada: ${row.column}`);
    }

    // Convierte emails de asignados en objectid reales de usuario
    const assigneeIds = row.assigneeEmails
      .map((email) => userIdByEmail[email])
      .filter((userId) => userId !== undefined);

    const votes = (row.votes ?? []).map((vote, index) => ({
      userId: userIdByEmail[vote.email],
      value: vote.value,
      votedAt: new Date(now.getTime() - (index + 1) * 47 * 60 * 1000),
    }));
    const storyPoints =
      votes.length > 0
        ? nearestStoryPoint(votes.map((vote) => vote.value))
        : row.storyPoints;

    const created = await taskModel.create({
      title: row.title,
      description: row.description ?? '',
      boardId: boardObjectId,
      columnId,
      sprintId: row.inActiveSprint ? activeSprintId : undefined,
      order: row.order,
      priority: row.priority ?? TaskPriority.MEDIUM,
      storyPoints,
      dueDate: row.dueDate,
      labels: row.labels,
      assigneeIds,
      links: row.links ?? [],
      checklist: row.checklist ?? [],
      storyPointVotingStatus: votes.length > 0 ? 'voting' : 'idle',
      storyPointVotes: votes,
    });
    taskIdByTitle[row.title] = created._id;
  }

  return taskIdByTitle;
}

export type ActivitySeed = {
  email: string;
  entityType: BoardActivityEntityType;
  action: string;
  message: string;
  minutesAgo: number;
};

export async function insertActivity(options: {
  activityModel: Model<BoardActivityLog>;
  boardObjectId: Types.ObjectId;
  userIdByEmail: Record<string, Types.ObjectId>;
  now: Date;
  entries: ActivitySeed[];
}): Promise<void> {
  const { activityModel, boardObjectId, userIdByEmail, now, entries } = options;
  await activityModel.insertMany(
    entries.map((entry) => ({
      boardId: boardObjectId,
      actorUserId: userIdByEmail[entry.email],
      actorEmail: entry.email,
      entityType: entry.entityType,
      action: entry.action,
      message: entry.message,
      createdAt: new Date(now.getTime() - entry.minutesAgo * 60 * 1000),
    })),
  );
}
