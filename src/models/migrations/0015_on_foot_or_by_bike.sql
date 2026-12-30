ALTER TABLE "activities" DROP CONSTRAINT "activities_kind_ck";--> statement-breakpoint
ALTER TABLE "activities" DROP CONSTRAINT "activities_finished_ck";--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "stretches" jsonb;--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "start_moved" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "end_moved" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" DROP COLUMN "by_slope";--> statement-breakpoint
-- a walk and a run are both on foot now: how fast each stretch was is in its figures
UPDATE "activities" SET "kind" = CASE "kind" WHEN 'cycle' THEN 'bike' ELSE 'foot' END WHERE "kind" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_kind_ck" CHECK ("activities"."kind" in ('foot', 'bike'));--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_finished_ck" CHECK ("activities"."finished_at" is null or ("activities"."kind" is not null and "activities"."distance_m" is not null and "activities"."outline" is not null
        and "activities"."track" is not null));