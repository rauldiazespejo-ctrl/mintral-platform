CREATE TYPE "public"."accion_log" AS ENUM('creo', 'edito', 'avanzo_etapa', 'comento', 'aprobo', 'rechazo');--> statement-breakpoint
CREATE TYPE "public"."alerta_tipo" AS ENUM('proximo_vencimiento', 'vencido', 'dependencia_bloqueada', 'cambio_estado');--> statement-breakpoint
CREATE TYPE "public"."apu_type" AS ENUM('mano_obra', 'material', 'equipo', 'subcontrato');--> statement-breakpoint
CREATE TYPE "public"."estado" AS ENUM('pendiente', 'en_progreso', 'en_revision', 'aprobado', 'rechazado', 'completado', 'atrasado');--> statement-breakpoint
CREATE TYPE "public"."etapa" AS ENUM('elaboracion', 'revision', 'aprobacion', 'completado', 'atrasado');--> statement-breakpoint
CREATE TYPE "public"."organization_role" AS ENUM('owner', 'admin', 'estimator', 'reviewer', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."prioridad" AS ENUM('baja', 'media', 'alta', 'critica');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('borrador', 'en_revision', 'enviado', 'ganado', 'perdido', 'archivado');--> statement-breakpoint
CREATE TYPE "public"."project_type" AS ENUM('superficie', 'subterranea', 'industrial', 'obra_civil');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('alta', 'media', 'baja');--> statement-breakpoint
CREATE TYPE "public"."tipo_documento" AS ENUM('calidad', 'hse', 'medio_ambiente', 'revision_presupuesto', 'aprobacion_presupuesto');--> statement-breakpoint
CREATE TYPE "public"."turno" AS ENUM('7x7', '5x2', '4x3', '14x14');--> statement-breakpoint
CREATE TYPE "public"."wbs_type" AS ENUM('capitulo', 'subcapitulo', 'partida');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer,
	"user_name" varchar(255),
	"action" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "apu_resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"budget_item_id" integer NOT NULL,
	"type" "apu_type" NOT NULL,
	"description" varchar(255) NOT NULL,
	"unit" varchar(50),
	"quantity" varchar(50),
	"unit_price" numeric(18, 2),
	"total_price" numeric(18, 2),
	"rendimiento" varchar(50),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budget_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"wbs_node_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"description" varchar(500),
	"unit" varchar(50),
	"quantity" varchar(50),
	"rendimiento" varchar(50),
	"unit_price" numeric(18, 2),
	"total_price" numeric(18, 2),
	"formula" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cronograma_actividad_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"usuario" varchar(100),
	"accion" "accion_log" NOT NULL,
	"descripcion" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cronograma_alertas" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"tipo" "alerta_tipo" NOT NULL,
	"mensaje" varchar(500),
	"leida" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cronograma_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer,
	"tipo_documento" "tipo_documento" NOT NULL,
	"nombre" varchar(255) NOT NULL,
	"descripcion" text,
	"responsable" varchar(100),
	"responsable_email" varchar(100),
	"etapa" "etapa" DEFAULT 'elaboracion' NOT NULL,
	"fecha_inicio" timestamp,
	"fecha_limite" timestamp,
	"fecha_completado" timestamp,
	"dias_alertar" integer DEFAULT 3,
	"dependencia_id" integer,
	"prioridad" "prioridad" DEFAULT 'media' NOT NULL,
	"estado" "estado" DEFAULT 'pendiente' NOT NULL,
	"progreso_porcentaje" integer DEFAULT 0,
	"notas" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer,
	"name" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"status" varchar(30) DEFAULT 'stored' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"role" "organization_role" DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_parameters" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"category" varchar(100) NOT NULL,
	"key" varchar(100) NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_alerts" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer,
	"resource_name" varchar(255) NOT NULL,
	"severity" "severity" DEFAULT 'media' NOT NULL,
	"current_price" numeric(18, 2),
	"previous_price" numeric(18, 2),
	"variation" numeric(10, 2),
	"message" text,
	"resolved" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"name" varchar(255) NOT NULL,
	"client" varchar(255),
	"description" text,
	"type" "project_type" DEFAULT 'superficie' NOT NULL,
	"status" "project_status" DEFAULT 'borrador' NOT NULL,
	"region" varchar(100),
	"comuna" varchar(100),
	"altitud" varchar(20),
	"distancia_santiago" varchar(50),
	"turno" "turno" DEFAULT '7x7',
	"monto_total" numeric(18, 2),
	"fecha_limite" timestamp,
	"fecha_inicio" timestamp,
	"fecha_termino" timestamp,
	"created_by" varchar(255),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "organization_id" integer;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"union_id" varchar(255) NOT NULL,
	"name" varchar(255),
	"email" varchar(320),
	"avatar" text,
	"role" "role" DEFAULT 'user' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"last_sign_in_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_union_id_unique" UNIQUE("union_id")
);
--> statement-breakpoint
CREATE TABLE "wbs_nodes" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"code" varchar(50) NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" "wbs_type" DEFAULT 'partida' NOT NULL,
	"parent_id" integer,
	"order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD CONSTRAINT "apu_resources_budget_item_id_budget_items_id_fk" FOREIGN KEY ("budget_item_id") REFERENCES "public"."budget_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_wbs_node_id_wbs_nodes_id_fk" FOREIGN KEY ("wbs_node_id") REFERENCES "public"."wbs_nodes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_actividad_log" ADD CONSTRAINT "cronograma_actividad_log_item_id_cronograma_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."cronograma_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_alertas" ADD CONSTRAINT "cronograma_alertas_item_id_cronograma_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."cronograma_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_items" ADD CONSTRAINT "cronograma_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_parameters" ADD CONSTRAINT "organization_parameters_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wbs_nodes" ADD CONSTRAINT "wbs_nodes_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "organization_members_org_user_idx" ON "organization_members" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_parameters_org_key_idx" ON "organization_parameters" USING btree ("organization_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "organizations_slug_idx" ON "organizations" USING btree ("slug");
