import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { projectRouter, alertRouter, activityRouter } from "./project-router";
import { cronogramaRouter } from "./cronograma-router";
import { aiRouter } from "./ai-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  projects: projectRouter,
  alerts: alertRouter,
  activities: activityRouter,
  cronograma: cronogramaRouter,
  ai: aiRouter,
});

export type AppRouter = typeof appRouter;
