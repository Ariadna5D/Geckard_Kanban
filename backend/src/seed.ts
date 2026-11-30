import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from './app.module';
import { Board } from './boards/schemas/board.schema';
import { BoardActivityLog } from './boards/schemas/board-activity-log.schema';
import { Notification } from './notifications/schemas/notification.schema';
import { Task } from './tasks/schemas/task.schema';
import { User } from './users/schemas/user.schema';
import {
  seedFreeBoard,
  seedInviteBoard,
  seedShowcaseBoard,
  seedTourBoard,
} from './seed/board-seeds';
import {
  removePreviousDemoData,
  SeedModels,
  upsertDemoUsers,
} from './seed/helpers';

const seedLogger = new Logger('SeedScript');

/**
 * Crea o reinicia los datos de la demo
 */
async function bootstrap(): Promise<void> {
  seedLogger.log('Iniciando seed demo');

  // Levantar contexto Nest sin abrir servidor http
  const application = await NestFactory.createApplicationContext(AppModule);
  const models: SeedModels = {
    userModel: application.get<Model<User>>(getModelToken(User.name)),
    boardModel: application.get<Model<Board>>(getModelToken(Board.name)),
    taskModel: application.get<Model<Task>>(getModelToken(Task.name)),
    notificationModel: application.get<Model<Notification>>(
      getModelToken(Notification.name),
    ),
    activityModel: application.get<Model<BoardActivityLog>>(
      getModelToken(BoardActivityLog.name),
    ),
  };

  let exitCode = 0;
  try {
    await removePreviousDemoData(models);
    const userIdByEmail = await upsertDemoUsers(models.userModel);

    const context = { models, userIdByEmail, now: new Date() };
    await seedShowcaseBoard(context);
    await seedTourBoard(context);
    await seedInviteBoard(context);
    await seedFreeBoard(context);

    seedLogger.log('Seed completado');
  } catch (error) {
    seedLogger.error('Error en seed.', error as Error);
    exitCode = 1;
  } finally {
    // Cerrar contexto para no dejar proceso colgado
    await application.close();
    process.exit(exitCode);
  }
}

void bootstrap();
