const POLL_INTERVAL_MS = 60 * 1000; // Kontrollera varje minut för exakt 16-minutersintervall

const globalForEmailScheduler = globalThis as typeof globalThis & {
  __nowesteCouponSchedulerStarted?: boolean;
  __nowesteCouponSchedulerRunning?: boolean;
};

/**
 * Next.js server-side instrumentation hook.
 * Startar en lättviktig bakgrundsschemaläggare i Node.js-runtime som var 60:e sekund
 * kontrollerar om någon samtyckt kund ska få nya erbjudanden & rabattkuponger (var 16:e minut)
 * eller fångar upp ev. missade registrerings-/välkomstmejl.
 *
 * Dubbla utskick förhindras av atomisk databasreservation och 16-minuters spärr.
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
      const { runSixteenMinuteCouponAutomation } = await import(
        "@/lib/emailMarketing"
      );
      await runSixteenMinuteCouponAutomation({
        createdBy: "auto_16m_scheduler",
      });
    } catch (err) {
      console.error("[EmailScheduler] 16-minutersutskick misslyckades:", err);
    } finally {
      globalForEmailScheduler.__nowesteCouponSchedulerRunning = false;
    }
  };

  const initialTimer = setTimeout(() => {
    void tick();
  }, 10 * 1000);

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
