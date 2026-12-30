ALTER TABLE "activities" ADD COLUMN "from_app" text;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_from_app_ck" CHECK ("activities"."from_app" in ('fitotrack', 'gpx'));