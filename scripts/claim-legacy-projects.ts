/**
 * Migración one-off — proyectos legacy sin organización
 *
 * Las bases de datos anteriores al modelo multi-organización tienen proyectos
 * con organization_id NULL. Este script los asigna a la organización del
 * administrador local configurado (ADMIN_EMAIL). Antes esta lógica vivía en el
 * login del admin y corría en CADA inicio de sesión; ahora es un paso de
 * migración explícito que se ejecuta una sola vez.
 *
 * Uso:
 *   ADMIN_EMAIL=owner@example.com npx tsx scripts/claim-legacy-projects.ts
 */
import "dotenv/config";
import { eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/schema";

const { users, organizationMembers, projects } = schema;

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
if (!email) throw new Error("ADMIN_EMAIL is required");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

const db = drizzle(postgres(process.env.DATABASE_URL, { prepare: false, max: 1 }), { schema });

const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
if (!user) throw new Error(`No user found for ${email}`);

const [membership] = await db.select({ organizationId: organizationMembers.organizationId })
  .from(organizationMembers).where(eq(organizationMembers.userId, user.id)).limit(1);
if (!membership) throw new Error(`User ${email} has no organization membership`);

const claimed = await db.update(projects)
  .set({ organizationId: membership.organizationId, updatedAt: new Date() })
  .where(isNull(projects.organizationId))
  .returning({ id: projects.id });

console.log(`[claim] assigned ${claimed.length} legacy project(s) to organization ${membership.organizationId}`);
process.exit(0);
