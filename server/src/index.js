import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { startReminderScheduler, stopReminderScheduler } from './utils/reminders.js';

async function start() {
  try {
    await connectDB();
    startReminderScheduler();
    const server = app.listen(env.port, () => {
      console.log(`[api] HobbyShare API listening on http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[api] ${signal} received, shutting down…`);
      stopReminderScheduler();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      console.error(`[api] Port ${env.port} is already in use. Change PORT in server/.env.`);
    } else {
      console.error('[api] Failed to start:', error);
    }
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('[api] Unhandled rejection:', reason);
});

start();
