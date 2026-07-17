import { TRPCError } from "@trpc/server";
import { and, asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { organizationMembers, organizations, users } from "../db/schema";
import { authedQuery, createRouter, organizationOwnerProcedure } from "./middleware";
import { getDb } from "./queries/connection";

const organizationRole = z.enum(["owner", "admin", "estimator", "reviewer", "viewer"]);

export function assertOrganizationRetainsOwner(currentRole: string, ownerCount: number) {
  if (currentRole === "owner" && ownerCount <= 1) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "La organización debe conservar al menos un propietario" });
  }
}

async function lockOrganization(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organizationId: number,
) {
  const [organization] = await tx.select({ id: organizations.id }).from(organizations)
    .where(eq(organizations.id, organizationId)).for("update");
  if (!organization) throw new TRPCError({ code: "NOT_FOUND", message: "Organización no encontrada" });
}

async function requireMembership(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organizationId: number,
  membershipId: number,
) {
  const [membership] = await tx.select().from(organizationMembers).where(and(
    eq(organizationMembers.id, membershipId),
    eq(organizationMembers.organizationId, organizationId),
  ));
  if (!membership) throw new TRPCError({ code: "NOT_FOUND", message: "Miembro no encontrado" });
  return membership;
}

async function assertOwnerCanBeChanged(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organizationId: number,
  currentRole: string,
) {
  if (currentRole !== "owner") return;
  const [owners] = await tx.select({ value: count() }).from(organizationMembers).where(and(
    eq(organizationMembers.organizationId, organizationId),
    eq(organizationMembers.role, "owner"),
  ));
  assertOrganizationRetainsOwner(currentRole, owners?.value ?? 0);
}

export const organizationRouter = createRouter({
  memberships: authedQuery.query(({ ctx }) => getDb()
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      role: organizationMembers.role,
    })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
    .where(eq(organizationMembers.userId, ctx.user.id))
    .orderBy(asc(organizations.name))),

  members: authedQuery.query(({ ctx }) => getDb()
    .select({
      membershipId: organizationMembers.id,
      userId: users.id,
      unionId: users.unionId,
      name: users.name,
      email: users.email,
      avatar: users.avatar,
      role: organizationMembers.role,
      createdAt: organizationMembers.createdAt,
    })
    .from(organizationMembers)
    .innerJoin(users, eq(organizationMembers.userId, users.id))
    .where(eq(organizationMembers.organizationId, ctx.organizationId))
    .orderBy(asc(users.name), asc(users.unionId))),

  rename: organizationOwnerProcedure.input(z.object({ name: z.string().trim().min(2).max(255) }))
    .mutation(async ({ input, ctx }) => {
      const organizationId = ctx.organizationId!;
      const [organization] = await getDb().update(organizations)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(organizations.id, organizationId))
        .returning({ id: organizations.id, name: organizations.name });
      if (!organization) throw new TRPCError({ code: "NOT_FOUND", message: "Organización no encontrada" });
      return organization;
    }),

  addMember: organizationOwnerProcedure.input(z.object({
    unionId: z.string().trim().min(1).max(255),
    role: organizationRole,
  })).mutation(async ({ input, ctx }) => getDb().transaction(async (tx) => {
    const organizationId = ctx.organizationId!;
    await lockOrganization(tx, organizationId);
    const [user] = await tx.select({ id: users.id, name: users.name }).from(users)
      .where(eq(users.unionId, input.unionId)).limit(1);
    if (!user) {
      throw new TRPCError({ code: "NOT_FOUND", message: "El usuario debe iniciar sesión al menos una vez antes de ser agregado" });
    }
    const [existing] = await tx.select({ id: organizationMembers.id }).from(organizationMembers).where(and(
      eq(organizationMembers.organizationId, organizationId),
      eq(organizationMembers.userId, user.id),
    )).limit(1);
    if (existing) throw new TRPCError({ code: "CONFLICT", message: "El usuario ya pertenece a esta organización" });
    const [membership] = await tx.insert(organizationMembers).values({
      organizationId,
      userId: user.id,
      role: input.role,
    }).returning();
    return { ...membership, name: user.name };
  })),

  updateMember: organizationOwnerProcedure.input(z.object({
    membershipId: z.number().int().positive(),
    role: organizationRole,
  })).mutation(async ({ input, ctx }) => getDb().transaction(async (tx) => {
    const organizationId = ctx.organizationId!;
    await lockOrganization(tx, organizationId);
    const membership = await requireMembership(tx, organizationId, input.membershipId);
    if (membership.role === "owner" && input.role !== "owner") {
      await assertOwnerCanBeChanged(tx, organizationId, membership.role);
    }
    const [updated] = await tx.update(organizationMembers).set({ role: input.role })
      .where(eq(organizationMembers.id, membership.id)).returning();
    return updated;
  })),

  removeMember: organizationOwnerProcedure.input(z.object({ membershipId: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => getDb().transaction(async (tx) => {
      const organizationId = ctx.organizationId!;
      const currentUserId = ctx.user!.id;
      await lockOrganization(tx, organizationId);
      const membership = await requireMembership(tx, organizationId, input.membershipId);
      if (membership.userId === currentUserId) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "No puede eliminar su propia membresía activa" });
      }
      await assertOwnerCanBeChanged(tx, organizationId, membership.role);
      await tx.delete(organizationMembers).where(eq(organizationMembers.id, membership.id));
      return { id: membership.id };
    })),
});
