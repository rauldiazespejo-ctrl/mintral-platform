import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { projectRouter, alertRouter, activityRouter } from "./project-router";
import { cronogramaRouter } from "./cronograma-router";
import { aiRouter } from "./ai-router";
import { apuRouter, budgetRouter, documentRouter, parameterRouter } from "./operations-router";
import { reportRouter } from "./report-router";
import { organizationRouter } from "./organization-router";
import { historicalPriceRouter } from "./price-router";
import { tenderRouter } from "./tender-router";
import { itemizedRouter } from "./itemized-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  projects: projectRouter,
  alerts: alertRouter,
  activities: activityRouter,
  cronograma: cronogramaRouter,
  ai: aiRouter,
  budget: budgetRouter,
  apu: apuRouter,
  parameters: parameterRouter,
  documents: documentRouter,
  reports: reportRouter,
  organization: organizationRouter,
  historicalPrices: historicalPriceRouter,
  tender: tenderRouter,
  itemized: itemizedRouter,
});

export type AppRouter = typeof appRouter;
