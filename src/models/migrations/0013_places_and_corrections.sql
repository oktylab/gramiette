ALTER TABLE "activities" ADD COLUMN "fixes" jsonb;--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "corrections" jsonb DEFAULT '[]'::jsonb NOT NULL;