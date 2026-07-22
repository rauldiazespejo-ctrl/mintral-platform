ALTER TABLE "historical_prices" ALTER COLUMN "validation_status" SET DEFAULT 'pendiente_revision';--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "created_by" integer;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "created_by" integer;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "budget_items" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "created_by" integer;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "reviewed_by" integer;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
UPDATE "historical_prices" SET "validation_status" = 'pendiente_revision' WHERE "validation_status" = 'aprobado';--> statement-breakpoint
UPDATE "budget_items" SET "validation_status" = 'pendiente_revision' WHERE "validation_status" = 'aprobado';--> statement-breakpoint
UPDATE "apu_resources" SET "validation_status" = 'pendiente_revision' WHERE "validation_status" = 'aprobado';--> statement-breakpoint
ALTER TABLE "apu_resources" ADD CONSTRAINT "apu_resources_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD CONSTRAINT "apu_resources_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD CONSTRAINT "historical_prices_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historical_prices" ADD CONSTRAINT "historical_prices_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
