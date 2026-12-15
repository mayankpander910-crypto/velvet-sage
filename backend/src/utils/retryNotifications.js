#!/usr/bin/env node
/**
 * CLI: retry queued WhatsApp notifications that are still pending or previously failed.
 *
 *   npm run whatsapp:retry            → reset FAILED → PENDING, then dispatch everything due
 *   npm run whatsapp:retry -- --dry   → only list what would be dispatched
 *
 * Normally the in-process scheduler (started by src/server.js) drains the outbox
 * every 30s. This script is for cron jobs on hosts that sleep idle processes
 * (e.g. free-tier PaaS), or for manual catch-up after a long WhatsApp outage.
 */
import 'dotenv/config';
import { prisma } from '../config/prisma.js';
import { dispatchPending } from '../services/notification.service.js';
import { whatsappConfig } from '../services/whatsapp.service.js';

async function main() {
  const dry = process.argv.includes('--dry');
  const cfg = whatsappConfig();

  const pending = await prisma.notificationLog.count({ where: { status: 'PENDING' } });
  const failed = await prisma.notificationLog.count({ where: { status: 'FAILED' } });
  console.log(`[whatsapp:retry] outbox → pending: ${pending}, failed: ${failed} · mode: ${cfg.live ? 'LIVE' : 'simulation'}`);

  if (!pending && !failed) { console.log('[whatsapp:retry] nothing to do.'); return; }

  if (dry) {
    const rows = await prisma.notificationLog.findMany({
      where: { status: { in: ['PENDING', 'FAILED'] } },
      orderBy: { createdAt: 'asc' },
      take: 50,
      include: { appointment: { select: { reference: true } } },
    });
    for (const r of rows) console.log(`  - ${r.type} · ${r.appointment?.reference || '—'} · ${r.status} · attempts ${r.attempts}`);
    return;
  }

  // Failed rows are only retried manually from Admin → Notifications; here we
  // reset ones that still have attempts left and let the dispatcher do the rest.
  await prisma.notificationLog.updateMany({
    where: { status: 'FAILED', attempts: { lt: 8 } },
    data: { status: 'PENDING' },
  });

  const results = await dispatchPending();
  const sent = results.filter((r) => r.status === 'SENT').length;
  const skipped = results.filter((r) => r.status === 'SKIPPED').length;
  const still = results.filter((r) => r.status === 'PENDING' || r.status === 'FAILED').length;
  console.log(`[whatsapp:retry] processed ${results.length} → sent: ${sent}, simulated: ${skipped}, deferred/failed: ${still}`);
}

main()
  .catch((err) => { console.error('[whatsapp:retry] fatal:', err.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
