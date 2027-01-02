const POLL_INTERVAL_MS = 5 * 60 * 1000; // Kontrollera var 5:e minut för exakt 12-timmarsintervall

const globalForEmailScheduler = globalThis as typeof globalThis & {
  __nowesteCouponSchedulerStarted?: boolean;
  __nowesteCouponSchedulerRunning?: boolean;
};

/**
 * Next.js server-side instrumentation hook.
 * Startar en lättviktig bakgrundsschemaläggare i Node.js-runtime som var 5:e minut
 * kontrollerar om någon samtyckt kund ska få nya erbjudanden och rabattkuponger
 * (automatiskt var 12:e timme) samt fångar upp missade välkomstmejl och övergivna varukorgar.
 *
 * Dubbla utskick förhindras av atomisk databasreservation och 12-timmars spärr.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.DISABLE_EMAIL_SCHEDULER === "1") return;
  if (globalForEmailScheduler.__nowesteCouponSchedulerStarted) return;

  globalForEmailScheduler.__nowesteCouponSchedulerStarted = true;

  const tick = async () => {
    if (globalForEmailScheduler.__nowesteCouponSchedulerRunning) return;
    globalForEmailScheduler.__nowesteCouponSchedulerRunning = true;
    try {
      const {
        runTwelveHourCouponAutomation,
        runAbandonedCartAutomation,
      } = await import("@/lib/emailMarketing");
      await runTwelveHourCouponAutomation({
        createdBy: "auto_12h_scheduler",
      });
      await runAbandonedCartAutomation({
        createdBy: "auto_abandoned_cart_scheduler",
      }).catch(() => {});
    } catch (err) {
      console.error("[EmailScheduler] 12-timmarsutskick misslyckades:", err);
    } finally {
      globalForEmailScheduler.__nowesteCouponSchedulerRunning = false;
    }
  };

  const initialTimer = setTimeout(() => {
    void tick();
  }, 15 * 1000);

  if (typeof initialTimer.unref === "function") {
    initialTimer.unref();
  }

  const timer = setInterval(() => {
    void tick();
  }, POLL_INTERVAL_MS);

  if (typeof timer.unref === "function") {
    timer.unref();
  }
}
