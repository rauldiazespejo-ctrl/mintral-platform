import { ErrorMessages } from "../contracts/constants";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const createRouter = t.router;
export const publicQuery = t.procedure;

const requireAuth = t.middleware(async (opts) => {
  const { ctx, next } = opts;

  if (!ctx.user || !ctx.organizationId || !ctx.organizationRole) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: ErrorMessages.unauthenticated,
    });
  }

  return next({ ctx: { ...ctx, user: ctx.user, organizationId: ctx.organizationId, organizationRole: ctx.organizationRole } });
});

function requireRole(role: string) {
  return t.middleware(async (opts) => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== role) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: ErrorMessages.insufficientRole,
      });
    }

    return next({ ctx: { ...ctx, user: ctx.user } });
  });
}

export const authedQuery = t.procedure.use(requireAuth);
export const adminQuery = authedQuery.use(requireRole("admin"));

const requireOrganizationRole = (allowed: TrpcContext["organizationRole"][]) => t.middleware(({ ctx, next }) => {
  if (!ctx.organizationRole || !allowed.includes(ctx.organizationRole)) {
    throw new TRPCError({ code: "FORBIDDEN", message: ErrorMessages.insufficientRole });
  }
  return next({ ctx });
});

export const organizationAdminProcedure = authedQuery.use(requireOrganizationRole(["owner", "admin"]));
export const organizationOwnerProcedure = authedQuery.use(requireOrganizationRole(["owner"]));
export const estimatorProcedure = authedQuery.use(requireOrganizationRole(["owner", "admin", "estimator"]));
export const reviewerProcedure = authedQuery.use(requireOrganizationRole(["owner", "admin", "estimator", "reviewer"]));
