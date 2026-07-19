CREATE TYPE "public"."document_classification" AS ENUM('publico', 'interno', 'confidencial', 'desconocido');--> statement-breakpoint
CREATE TYPE "public"."issue_severity" AS ENUM('informativa', 'advertencia', 'critica');--> statement-breakpoint
CREATE TYPE "public"."provenance_kind" AS ENUM('fuente', 'derivado', 'ingreso_usuario', 'propuesta_ia');--> statement-breakpoint
CREATE TYPE "public"."validation_status" AS ENUM('borrador_validacion', 'pendiente_revision', 'aprobado', 'rechazado');--> statement-breakpoint
CREATE TABLE "data_quality_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"document_id" integer NOT NULL,
	"source_page" integer,
	"category" varchar(100) NOT NULL,
	"severity" "issue_severity" DEFAULT 'advertencia' NOT NULL,
	"description" text NOT NULL,
	"original_value" text,
	"status" varchar(30) DEFAULT 'abierta' NOT NULL,
	"resolution" text,
	"resolved_by" integer,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_id" integer NOT NULL,
	"page_number" integer NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "extracted_facts" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"document_id" integer NOT NULL,
	"project_id" integer,
	"entity_type" varchar(100) NOT NULL,
	"field_name" varchar(100) NOT NULL,
	"value_json" jsonb NOT NULL,
	"source_page" integer NOT NULL,
	"source_section" varchar(255),
	"evidence_excerpt" text NOT NULL,
	"confidence" numeric(5, 4) NOT NULL,
	"provenance_kind" "provenance_kind" DEFAULT 'fuente' NOT NULL,
	"validation_status" "validation_status" DEFAULT 'pendiente_revision' NOT NULL,
	"created_by" integer,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "status" SET DATA TYPE "public"."validation_status" USING (CASE WHEN "status" IN ('approved', 'aprobado') THEN 'aprobado'::"public"."validation_status" WHEN "status" IN ('rejected', 'rechazado') THEN 'rechazado'::"public"."validation_status" ELSE 'borrador_validacion'::"public"."validation_status" END);--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "status" SET DEFAULT 'borrador_validacion'::"public"."validation_status";--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "type" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "type" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "turno" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "currency" varchar(3);--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "source" varchar(500);--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "source_document_id" integer;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "source_page" integer;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "validation_status" "validation_status" DEFAULT 'pendiente_revision' NOT NULL;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "currency" varchar(3);--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "source" varchar(500);--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "source_document_id" integer;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "source_page" integer;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "validation_status" "validation_status" DEFAULT 'pendiente_revision' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "original_filename" varchar(255);--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "classification" "document_classification" DEFAULT 'desconocido' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "checksum_sha256" varchar(64);--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "extraction_method" varchar(100) DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "external_processing_allowed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "uploaded_by" integer;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "source_document_id" integer;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "source_page" integer;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "validation_status" "validation_status" DEFAULT 'aprobado' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "code" varchar(100);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "data_status" "validation_status" DEFAULT 'pendiente_revision' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "source_label" varchar(500);--> statement-breakpoint
UPDATE "documents" SET "original_filename" = COALESCE("original_filename", "name"), "extraction_method" = 'legacy_requires_checksum_review' WHERE "checksum_sha256" IS NULL;--> statement-breakpoint
ALTER TABLE "data_quality_issues" ADD CONSTRAINT "data_quality_issues_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_quality_issues" ADD CONSTRAINT "data_quality_issues_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_quality_issues" ADD CONSTRAINT "data_quality_issues_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_pages" ADD CONSTRAINT "document_pages_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "extracted_facts" ADD CONSTRAINT "extracted_facts_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "data_quality_issues_document_idx" ON "data_quality_issues" USING btree ("document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_pages_document_page_idx" ON "document_pages" USING btree ("document_id","page_number");--> statement-breakpoint
CREATE INDEX "extracted_facts_document_idx" ON "extracted_facts" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "extracted_facts_project_idx" ON "extracted_facts" USING btree ("project_id");--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD CONSTRAINT "historical_prices_source_document_id_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "documents_org_checksum_idx" ON "documents" USING btree ("organization_id","checksum_sha256");
