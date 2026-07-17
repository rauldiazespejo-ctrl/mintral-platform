import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { projects } from "../../db/schema";
import { getDb } from "../queries/connection";

export async function requireOrganizationProject(projectId: number, organizationId: number) {
  const [project] = await getDb().select({ id: projects.id }).from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.organizationId, organizationId)));
  if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
  return project;
}
