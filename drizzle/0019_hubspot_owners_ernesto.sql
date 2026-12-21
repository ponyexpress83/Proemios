CREATE TABLE "crm_hubspot_owners" (
	"user_id" text PRIMARY KEY NOT NULL,
	"portal_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"owner_email" text,
	"active" boolean DEFAULT true NOT NULL,
	"verified_at" timestamp with time zone NOT NULL,
	"updated_by" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ernesto_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text NOT NULL,
	"deal_id" uuid,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"summary" text NOT NULL,
	"basis" text NOT NULL,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"decided_at" timestamp with time zone,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ernesto_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text NOT NULL,
	"deal_id" uuid,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"tools" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crm_hubspot_owners" ADD CONSTRAINT "crm_hubspot_owners_user_id_auth_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ernesto_actions" ADD CONSTRAINT "ernesto_actions_actor_id_auth_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ernesto_messages" ADD CONSTRAINT "ernesto_messages_actor_id_auth_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "crm_hubspot_owner_unique" ON "crm_hubspot_owners" USING btree ("portal_id","owner_id");--> statement-breakpoint
CREATE INDEX "ernesto_actions_actor_idx" ON "ernesto_actions" USING btree ("actor_id","status");--> statement-breakpoint
CREATE INDEX "ernesto_messages_actor_idx" ON "ernesto_messages" USING btree ("actor_id","created_at");