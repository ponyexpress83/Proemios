CREATE TABLE "platform_consent_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"lead_id" uuid,
	"user_id" text,
	"purpose" text NOT NULL,
	"channel" text NOT NULL,
	"status" text NOT NULL,
	"notice_version" text NOT NULL,
	"text_version" text NOT NULL,
	"text_shown" text,
	"source" text NOT NULL,
	"actor_id" text,
	"evidence" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_consent_records" ADD CONSTRAINT "platform_consent_records_actor_id_auth_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."auth_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "consent_email_idx" ON "platform_consent_records" USING btree ("email","purpose","channel","created_at");--> statement-breakpoint
CREATE INDEX "consent_lead_idx" ON "platform_consent_records" USING btree ("lead_id");