CREATE TABLE "platform_quote_materials" (
 "quote_id" uuid PRIMARY KEY REFERENCES "platform_quote_records"("quote_id") ON DELETE RESTRICT,
 "author_id" text NOT NULL REFERENCES "auth_users"("id") ON DELETE RESTRICT,
 "storage_key" text NOT NULL,
 "mime" text NOT NULL,
 "size" integer NOT NULL,
 "reviewer_id" text REFERENCES "auth_users"("id") ON DELETE SET NULL,
 "reviewed_at" timestamp with time zone,
 "word_count" integer,
 "expires_at" timestamp with time zone NOT NULL,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
