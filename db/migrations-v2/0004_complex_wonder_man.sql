CREATE TABLE "historical_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"resource_name" varchar(255) NOT NULL,
	"category" varchar(100) NOT NULL,
	"unit" varchar(50) NOT NULL,
	"price" numeric(18, 2) NOT NULL,
	"currency" varchar(3) DEFAULT 'CLP' NOT NULL,
	"region" varchar(100),
	"source" varchar(500) NOT NULL,
	"observed_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "historical_prices" ADD CONSTRAINT "historical_prices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "historical_prices_org_date_idx" ON "historical_prices" USING btree ("organization_id","observed_at");--> statement-breakpoint
CREATE INDEX "historical_prices_org_resource_idx" ON "historical_prices" USING btree ("organization_id","resource_name");