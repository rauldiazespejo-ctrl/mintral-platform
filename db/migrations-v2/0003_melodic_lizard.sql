ALTER TABLE "documents" ADD COLUMN "source_type" varchar(100) DEFAULT 'text/plain' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "source_size" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "page_count" integer;