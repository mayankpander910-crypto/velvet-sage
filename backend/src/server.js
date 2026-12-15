import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { dispatchPending } from './services/notification.service.js';

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`[api] Velvet & Sage API listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
});

/* Background retry loop for WhatsApp notifications (every 60s) */
const retryTimer = setInterval(() => {
  dispatchPending().catch((err) => console.error('[notify-retry]', err.message));
}, 60_000);
retryTimer.unref?.();

/* Graceful shutdown */
const shutdown = async (signal) => {
  console.log(`[api] ${signal} received — shutting down`);
  clearInterval(retryTimer);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 8000).unref();
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
