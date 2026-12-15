// An awaited, non-overlapping loop. Jobs remain durable in MongoDB on shutdown.
export function createMaintenanceWorker({ notifications, repository, now = Date.now,
  intervalMs = 15_000, cleanupIntervalMs = 60 * 60 * 1000, onResult = () => {}, onError = () => {} }) {
  let stopped = true, timer, active, lastCleanup;
  async function runOnce() {
    if (active) return active;
    active = (async () => {
      const result = {};
      try { result.notifications = await notifications.processBatch({ limit: 20 }); }
      catch { onError('notifications'); result.notificationsFailed = true; }
      if (lastCleanup === undefined || now() - lastCleanup >= cleanupIntervalMs) {
        try { result.cleanup = await repository.cleanupAbandonedUploads({ now: now(), limit: 100 }); lastCleanup = now(); }
        catch { onError('cleanup'); result.cleanupFailed = true; }
      }
      onResult(result); return result;
    })();
    try { return await active; } finally { active = undefined; }
  }
  async function tick() {
    if (stopped) return;
    await runOnce();
    if (!stopped) timer = setTimeout(tick, intervalMs);
  }
  return {
    runOnce,
    start() { if (!stopped) return; stopped = false; void tick(); },
    async stop() { stopped = true; clearTimeout(timer); await active; },
  };
}
