CREATE TABLE "platform_legal_acceptances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_key" text NOT NULL,
	"user_id" text NOT NULL,
	"document_id" text NOT NULL,
	"version" text NOT NULL,
	"hash" text,
	"context" text NOT NULL,
	"contract_id" uuid,
	"locale" text DEFAULT 'it' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_project_briefs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"status" text NOT NULL,
	"data" jsonb NOT NULL,
	"note" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_legal_acceptances" ADD CONSTRAINT "platform_legal_acceptances_user_id_auth_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_project_briefs" ADD CONSTRAINT "platform_project_briefs_project_id_platform_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."platform_projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_project_briefs" ADD CONSTRAINT "platform_project_briefs_created_by_auth_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "legal_acceptance_event_idx" ON "platform_legal_acceptances" USING btree ("event_key");--> statement-breakpoint
CREATE INDEX "legal_acceptance_user_idx" ON "platform_legal_acceptances" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_brief_version_idx" ON "platform_project_briefs" USING btree ("project_id","version");