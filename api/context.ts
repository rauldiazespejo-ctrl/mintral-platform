import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { User } from "../db/schema";
import { authenticateRequest } from "./kimi/auth";
import { logger } from "./lib/logger";

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  user?: User;
  organizationId?: number;
  organizationRole?: "owner" | "admin" | "estimator" | "reviewer" | "viewer";
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
): Promise<TrpcContext> {
  const ctx: TrpcContext = { req: opts.req, resHeaders: opts.resHeaders };
  try {
    const auth = await authenticateRequest(opts.req.headers);
    ctx.user = auth.user;
    ctx.organizationId = auth.organizationId;
    ctx.organizationRole = auth.organizationRole;
  } catch (e) {
    logger.error({ msg: 'Auth validation failed', error: e instanceof Error ? e.message : String(e) });
  }
  return ctx;
}
