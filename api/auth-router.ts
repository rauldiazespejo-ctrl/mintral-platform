import * as cookie from "cookie";
import { Session } from "../contracts/constants";
import { getSessionCookieOptions } from "./lib/cookies";
import { createRouter, authedQuery } from "./middleware";
import { z } from "zod";
import { getOrganizationMembership } from "./queries/users";
import { TRPCError } from "@trpc/server";
import { signSessionToken } from "./kimi/session";
import { env } from "./lib/env";

export const authRouter = createRouter({
  me: authedQuery.query(({ ctx }) => ({
    user: ctx.user,
    organization: { id: ctx.organizationId, role: ctx.organizationRole },
  })),
  switchOrganization: authedQuery.input(z.object({ organizationId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
    const membership = await getOrganizationMembership(ctx.user.id, input.organizationId);
    if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "No pertenece a la organización solicitada" });
    const token = await signSessionToken({ unionId: ctx.user.unionId, clientId: env.appId, organizationId: input.organizationId });
    const opts = getSessionCookieOptions(ctx.req.headers);
    ctx.resHeaders.append("set-cookie", cookie.serialize(Session.cookieName, token, {
      httpOnly: opts.httpOnly,
      path: opts.path,
      sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
      secure: opts.secure,
      maxAge: Session.maxAgeMs / 1000,
    }));
    return { organizationId: membership.organizationId, role: membership.role };
  }),
  logout: authedQuery.mutation(async ({ ctx }) => {
    const opts = getSessionCookieOptions(ctx.req.headers);
    ctx.resHeaders.append(
      "set-cookie",
      cookie.serialize(Session.cookieName, "", {
        httpOnly: opts.httpOnly,
        path: opts.path,
        sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
        secure: opts.secure,
        maxAge: 0,
      }),
    );
    return { success: true };
  }),
});
