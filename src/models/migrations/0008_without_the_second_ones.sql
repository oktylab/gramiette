ALTER TABLE "check_ins" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "favourite_foods" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "food_barcodes" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "import_runs" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "nutrition_targets" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_servings" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "check_ins" CASCADE;--> statement-breakpoint
DROP TABLE "favourite_foods" CASCADE;--> statement-breakpoint
DROP TABLE "food_barcodes" CASCADE;--> statement-breakpoint
DROP TABLE "import_runs" CASCADE;--> statement-breakpoint
DROP TABLE "nutrition_targets" CASCADE;--> statement-breakpoint
DROP TABLE "user_servings" CASCADE;--> statement-breakpoint
ALTER TABLE "foods" DROP CONSTRAINT IF EXISTS "foods_import_run_id_import_runs_id_fk";
--> statement-breakpoint
ALTER TABLE "foods" DROP COLUMN "import_run_id";