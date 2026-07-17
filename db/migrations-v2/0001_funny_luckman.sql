ALTER TABLE "activities" DROP CONSTRAINT "activities_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "apu_resources" DROP CONSTRAINT "apu_resources_budget_item_id_budget_items_id_fk";
--> statement-breakpoint
ALTER TABLE "budget_items" DROP CONSTRAINT "budget_items_wbs_node_id_wbs_nodes_id_fk";
--> statement-breakpoint
ALTER TABLE "budget_items" DROP CONSTRAINT "budget_items_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "cronograma_actividad_log" DROP CONSTRAINT "cronograma_actividad_log_item_id_cronograma_items_id_fk";
--> statement-breakpoint
ALTER TABLE "cronograma_alertas" DROP CONSTRAINT "cronograma_alertas_item_id_cronograma_items_id_fk";
--> statement-breakpoint
ALTER TABLE "cronograma_items" DROP CONSTRAINT "cronograma_items_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "price_alerts" DROP CONSTRAINT "price_alerts_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "wbs_nodes" DROP CONSTRAINT "wbs_nodes_project_id_projects_id_fk";
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apu_resources" ADD CONSTRAINT "apu_resources_budget_item_id_budget_items_id_fk" FOREIGN KEY ("budget_item_id") REFERENCES "public"."budget_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_wbs_node_id_wbs_nodes_id_fk" FOREIGN KEY ("wbs_node_id") REFERENCES "public"."wbs_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_actividad_log" ADD CONSTRAINT "cronograma_actividad_log_item_id_cronograma_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."cronograma_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_alertas" ADD CONSTRAINT "cronograma_alertas_item_id_cronograma_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."cronograma_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cronograma_items" ADD CONSTRAINT "cronograma_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wbs_nodes" ADD CONSTRAINT "wbs_nodes_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;