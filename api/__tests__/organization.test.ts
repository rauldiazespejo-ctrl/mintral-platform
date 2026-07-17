import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../../db/schema";
import type { TrpcContext } from "../context";

const dbState = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("../queries/connection", () => ({ getDb: () => dbState.db }));

import { organizationRouter } from "../organization-router";

let database: PGlite;

function context(role?: TrpcContext["organizationRole"], userId = 1): TrpcContext {
  return {
    req: new Request("https://example.test/api/trpc"),
    resHeaders: new Headers(),
    user: role ? {
      id: userId,
      unionId: `user-${userId}`,
      name: `Usuario ${userId}`,
      email: null,
      avatar: null,
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignInAt: new Date(),
    } : undefined,
    organizationId: role ? 1 : undefined,
    organizationRole: role,
  };
}

beforeAll(async () => {
  database = new PGlite();
  const directory = path.resolve("db/migrations-v2");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(directory, file), "utf8");
    await database.exec(sql.replaceAll("--> statement-breakpoint", ""));
  }
  dbState.db = drizzle(database, { schema });
});

beforeEach(async () => {
  await database.exec(`
    TRUNCATE organization_members, organizations, users RESTART IDENTITY CASCADE;
    INSERT INTO users (union_id, name) VALUES
      ('user-1', 'Propietario'),
      ('user-2', 'Lector'),
      ('user-3', 'Candidato');
    INSERT INTO organizations (name, slug) VALUES
      ('Mintral', 'mintral'),
      ('Otra empresa', 'otra-empresa');
    INSERT INTO organization_members (organization_id, user_id, role) VALUES
      (1, 1, 'owner'),
      (1, 2, 'viewer'),
      (2, 2, 'owner');
  `);
});

afterAll(async () => {
  await database.close();
  delete process.env.APP_ID;
  delete process.env.SESSION_SECRET;
  delete process.env.SESSION_ISSUER;
  delete process.env.SESSION_AUDIENCE;
});

describe("organization authorization and operations", () => {
  it("lists only the active organization members and all user memberships", async () => {
    const owner = organizationRouter.createCaller(context("owner"));
    const members = await owner.members();
    expect(members.map((member) => member.unionId)).toEqual(["user-2", "user-1"]);

    const multiOrganizationUser = organizationRouter.createCaller(context("viewer", 2));
    const memberships = await multiOrganizationUser.memberships();
    expect(memberships.map((membership) => membership.name)).toEqual(["Mintral", "Otra empresa"]);
  });

  it("renames the organization and manages an existing user membership", async () => {
    const owner = organizationRouter.createCaller(context("owner"));
    await expect(owner.rename({ name: "Mintral Operaciones" })).resolves.toMatchObject({ name: "Mintral Operaciones" });
    await expect(owner.addMember({ unionId: "user-3", role: "estimator" })).resolves.toMatchObject({ role: "estimator", userId: 3 });

    const added = (await owner.members()).find((member) => member.userId === 3);
    expect(added).toBeTruthy();
    await expect(owner.updateMember({ membershipId: added!.membershipId, role: "reviewer" })).resolves.toMatchObject({ role: "reviewer" });
    await expect(owner.removeMember({ membershipId: added!.membershipId })).resolves.toEqual({ id: added!.membershipId });
    expect((await owner.members()).some((member) => member.userId === 3)).toBe(false);
  });

  it("returns clear errors for unknown and duplicate users", async () => {
    const owner = organizationRouter.createCaller(context("owner"));
    await expect(owner.addMember({ unionId: "unknown", role: "viewer" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(owner.addMember({ unionId: "user-2", role: "viewer" })).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(owner.updateMember({ membershipId: 999, role: "viewer" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("preserves an owner and prevents deleting the active membership", async () => {
    const owner = organizationRouter.createCaller(context("owner"));
    await expect(owner.updateMember({ membershipId: 1, role: "admin" })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await expect(owner.removeMember({ membershipId: 1 })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    const secondOwner = await owner.addMember({ unionId: "user-3", role: "owner" });
    await expect(owner.updateMember({ membershipId: 1, role: "admin" })).resolves.toMatchObject({ role: "admin" });
    await expect(owner.removeMember({ membershipId: secondOwner.id })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });

  it("rejects member changes by non-owners before accessing the database", async () => {
    const caller = organizationRouter.createCaller(context("admin"));
    await expect(caller.addMember({ unionId: "user-3", role: "viewer" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.updateMember({ membershipId: 2, role: "reviewer" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.removeMember({ membershipId: 2 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects unauthenticated organization reads", async () => {
    const caller = organizationRouter.createCaller(context());
    await expect(caller.members()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("switches to another membership using a signed organization session", async () => {
    process.env.APP_ID = "test-client";
    process.env.SESSION_SECRET = "test-session-secret-with-at-least-32-characters";
    process.env.SESSION_ISSUER = "mintral-test";
    process.env.SESSION_AUDIENCE = "mintral-test-web";
    await database.exec("INSERT INTO organization_members (organization_id, user_id, role) VALUES (2, 1, 'reviewer')");

    const { authRouter } = await import("../auth-router");
    const ctx = context("owner");
    const caller = authRouter.createCaller(ctx);
    await expect(caller.switchOrganization({ organizationId: 999 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.switchOrganization({ organizationId: 2 })).resolves.toEqual({ organizationId: 2, role: "reviewer" });

    const cookieHeader = ctx.resHeaders.get("set-cookie");
    expect(cookieHeader).toContain("kimi_sid=");
    const token = cookieHeader!.match(/kimi_sid=([^;]+)/)?.[1];
    const { verifySessionToken } = await import("../kimi/session");
    await expect(verifySessionToken(token!)).resolves.toMatchObject({ unionId: "user-1", organizationId: 2 });
  });
});
