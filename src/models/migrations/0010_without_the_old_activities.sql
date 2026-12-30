ALTER TABLE "activities" RENAME TO "older_activities";--> statement-breakpoint
ALTER INDEX "activities_pkey" RENAME TO "older_activities_pkey";--> statement-breakpoint
ALTER INDEX "activities_user_date_idx" RENAME TO "older_activities_user_date_idx";--> statement-breakpoint
ALTER INDEX "activities_going_uq" RENAME TO "older_activities_going_uq";