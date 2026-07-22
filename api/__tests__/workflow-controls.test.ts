import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../../db/schema";
import type { TrpcContext } from "../context";

const dbState = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("../queries/connection", () => ({ getDb: () => dbState.db }));

import { budgetRouter, documentRouter } from "../operations-router";
import { tenderRouter } from "../tender-router";
import { processDueReportJobs, reportRouter } from "../report-router";

let database: PGlite;

function context(role: TrpcContext["organizationRole"], userId: number): TrpcContext {
  return {
    req: new Request("https://example.test/api/trpc"),
    resHeaders: new Headers(),
    user: { id: userId, unionId: `user-${userId}`, name: `Usuario ${userId}`, email: null, avatar: null, role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignInAt: new Date() },
    organizationId: 1,
    organizationRole: role,
  };
}

beforeAll(async () => {
  database = new PGlite();
  for (const file of (await readdir(path.resolve("db/migrations-v2"))).filter(name => name.endsWith(".sql")).sort()) {
    await database.exec((await readFile(path.resolve("db/migrations-v2", file), "utf8")).replaceAll("--> statement-breakpoint", ""));
  }
  dbState.db = drizzle(database, { schema });
});

beforeEach(async () => {
  await database.exec(`
    TRUNCATE organizations, users RESTART IDENTITY CASCADE;
    INSERT INTO users (union_id, name) VALUES ('user-1', 'Estimador'), ('user-2', 'Revisor');
    INSERT INTO organizations (name, slug) VALUES ('Mintral', 'mintral');
    INSERT INTO projects (organization_id, name, status, created_by) VALUES (1, 'Proyecto real', 'borrador', 'user-1');
    INSERT INTO documents (organization_id, name, content, uploaded_by) VALUES (1, 'BBTT.pdf', 'contenido verificable', 1);
    INSERT INTO extracted_facts (organization_id, document_id, entity_type, field_name, value_json, source_page, evidence_excerpt, confidence, created_by)
      VALUES (1, 1, 'proyecto', 'nombre', '"Proyecto real"', 1, 'Proyecto real', 0.99, 1);
    INSERT INTO data_quality_issues (organization_id, document_id, category, severity, description)
      VALUES (1, 1, 'bloqueo_valorizacion', 'critica', 'Faltan precios verificables');
  `);
});

afterAll(async () => database.close());

describe("controles de aprobación y segregación", () => {
  it("impide que un estimador use procedimientos de revisor", async () => {
    const estimator = documentRouter.createCaller(context("estimator", 1));
    await expect(estimator.reviewFact({ documentId: 1, factId: 1, status: "aprobado" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("bloquea G1 hasta aprobar hechos y resolver críticas", async () => {
    const reviewer = documentRouter.createCaller(context("reviewer", 2));
    await reviewer.reviewFact({ documentId: 1, factId: 1, status: "aprobado" });
    await expect(reviewer.approve({ id: 1, createProject: false })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await reviewer.resolveIssue({ documentId: 1, issueId: 1, resolution: "Se adjuntó cotización vigente y validada" });
    await expect(reviewer.approve({ id: 1, createProject: false })).resolves.toEqual({ success: true, projectId: null });
  });

  it("impide autoaprobar y exige una partida completa", async () => {
    const estimator = budgetRouter.createCaller(context("estimator", 1));
    const item = await estimator.create({ projectId: 1, description: "Montaje", unit: "un", quantity: 2, unitPrice: 1000, currency: "CLP", source: "Cotización Q-1" });
    const ownerAuthor = budgetRouter.createCaller(context("owner", 1));
    await expect(ownerAuthor.approve({ id: item.id, projectId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    const reviewer = budgetRouter.createCaller(context("reviewer", 2));
    await expect(reviewer.approve({ id: item.id, projectId: 1 })).resolves.toMatchObject({ validationStatus: "aprobado", reviewedBy: 2 });
  });

  it("controla GO, G1-G3 y genera el expediente sólo después de aprobar las puertas", async () => {
    await database.exec("UPDATE documents SET project_id = 1, status = 'aprobado' WHERE id = 1; UPDATE data_quality_issues SET status = 'resuelta' WHERE id = 1;");
    const estimatorBudget = budgetRouter.createCaller(context("estimator", 1));
    const item = await estimatorBudget.create({ projectId: 1, description: "Montaje", unit: "un", quantity: 2, unitPrice: 1000, currency: "CLP", source: "Cotización Q-1" });
    await budgetRouter.createCaller(context("reviewer", 2)).approve({ id: item.id, projectId: 1 });

    const estimatorTender = tenderRouter.createCaller(context("estimator", 1));
    const requirement = await estimatorTender.createRequirement({ projectId: 1, code: "TEC-001", area: "tecnica", requirement: "Entregar metodología aprobada", mandatory: true, evidence: "Metodología v1", responsible: "Jefe técnico", sourceDocumentId: 1, sourcePage: 1, rfiStatus: "no_requerida" });
    const reviewer = tenderRouter.createCaller(context("reviewer", 2));
    await reviewer.reviewRequirement({ projectId: 1, id: requirement.id, status: "aprobado" });
    await reviewer.setDecision({ projectId: 1, decision: "go", justification: "La oportunidad cumple criterios técnicos y comerciales" });
    await reviewer.reviewGate({ projectId: 1, gate: "G1", status: "aprobado", notes: "Documento y evidencia aprobados" });
    await reviewer.reviewGate({ projectId: 1, gate: "G2", status: "aprobado", notes: "Presupuesto completo y aprobado" });
    await reviewer.reviewGate({ projectId: 1, gate: "G3", status: "aprobado", notes: "Expediente revisado y autorizado" });
    const file = await reviewer.package({ projectId: 1 });
    expect(file.fileName).toBe("expediente-proyecto-real.md");
    expect(file.content).toContain("G3 APROBADA");
    expect(file.content).toContain("TEC-001");
    expect(file.content).toContain("CLP 2.000");
  });

  it("persiste y procesa reportes programados sin aceptar partidas pendientes", async () => {
    const estimator = budgetRouter.createCaller(context("estimator", 1));
    const item = await estimator.create({ projectId: 1, description: "Montaje", unit: "un", quantity: 2, unitPrice: 1000, currency: "CLP", source: "Cotización Q-1" });
    const reviewerContext = context("reviewer", 2);
    const reports = reportRouter.createCaller(reviewerContext);
    const pendingJob = await reports.schedule({ projectId: 1, runAt: new Date(Date.now() - 1_000).toISOString() });
    await expect(processDueReportJobs()).resolves.toEqual({ claimed: 1, completed: 0, failed: 1 });
    await expect(reports.jobFile({ id: pendingJob.id })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    await budgetRouter.createCaller(reviewerContext).approve({ id: item.id, projectId: 1 });
    const approvedJob = await reports.schedule({ projectId: 1, runAt: new Date(Date.now() - 1_000).toISOString() });
    await expect(processDueReportJobs()).resolves.toEqual({ claimed: 1, completed: 1, failed: 0 });
    const file = await reports.jobFile({ id: approvedJob.id });
    expect(file.fileName).toBe("presupuesto-proyecto-real.pdf");
    expect(Buffer.from(file.base64, "base64").subarray(0, 5).toString()).toBe("%PDF-");
  });
});
