CREATE TABLE "hubspot_links" (
	"portal_id" text NOT NULL,
	"kind" text NOT NULL,
	"local_key" text NOT NULL,
	"hubspot_id" text NOT NULL,
	"adopted" boolean DEFAULT false NOT NULL,
	"sent" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"discrepancies" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"synced_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hubspot_links_portal_id_kind_local_key_pk" PRIMARY KEY("portal_id","kind","local_key")
);
--> statement-breakpoint
CREATE TABLE "hubspot_sync_jobs" (
	"key" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"deal_key" text,
	"lead_id" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "hubspot_link_deal_unique" ON "hubspot_links" USING btree ("portal_id","hubspot_id") WHERE "hubspot_links"."kind" = 'deal';--> statement-breakpoint
CREATE INDEX "hubspot_job_due_idx" ON "hubspot_sync_jobs" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "hubspot_job_deal_idx" ON "hubspot_sync_jobs" USING btree ("deal_key");