import { and, asc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import * as schema from "../../db/schema";
import type { InsertUser } from "../../db/schema";
import { getDb } from "./connection";
import { env } from "../lib/env";

export async function findUserByUnionId(unionId: string) {
  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.unionId, unionId))
    .limit(1);
  return rows.at(0);
}

export async function upsertUser(data: InsertUser) {
  const values = { ...data };

  if (
    values.role === undefined &&
    values.unionId &&
    values.unionId === env.ownerUnionId
  ) {
    values.role = "admin";
  }

  const [user] = await getDb()
    .insert(schema.users)
    .values(values)
    .onConflictDoUpdate({
      target: schema.users.unionId,
      set: {
        name: values.name,
        email: values.email,
        avatar: values.avatar,
        role: values.role,
        lastSignInAt: new Date(),
        updatedAt: new Date(),
      },
    })
    .returning();

  const membership = await getDefaultOrganizationMembership(user.id);
  if (!membership) {
    await getDb().transaction(async (tx) => {
      const [organization] = await tx.insert(schema.organizations).values({
        name: values.name ? `${values.name} — Organización` : "Mi organización",
        slug: `org-${nanoid(12).toLowerCase()}`,
      }).returning({ id: schema.organizations.id });
      await tx.insert(schema.organizationMembers).values({ organizationId: organization.id, userId: user.id, role: "owner" });
    });
  }
  return user;
}

export async function getDefaultOrganizationMembership(userId: number) {
  const [membership] = await getDb().select().from(schema.organizationMembers)
    .where(eq(schema.organizationMembers.userId, userId))
    .orderBy(asc(schema.organizationMembers.id)).limit(1);
  return membership;
}

export async function getOrganizationMembership(userId: number, organizationId: number) {
  const [membership] = await getDb().select().from(schema.organizationMembers)
    .where(and(
      eq(schema.organizationMembers.userId, userId),
      eq(schema.organizationMembers.organizationId, organizationId),
    )).limit(1);
  return membership;
}
