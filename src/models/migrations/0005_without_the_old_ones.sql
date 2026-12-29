ALTER TABLE "body_measurements" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "body_weights" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "recent_searches" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "saved_meals" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "supplement_ingredients" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "body_measurements" CASCADE;--> statement-breakpoint
DROP TABLE "body_weights" CASCADE;--> statement-breakpoint
DROP TABLE "recent_searches" CASCADE;--> statement-breakpoint
DROP TABLE "recipe_ingredients" CASCADE;--> statement-breakpoint
DROP TABLE "saved_meals" CASCADE;--> statement-breakpoint
DROP TABLE "supplement_ingredients" CASCADE;--> statement-breakpoint
ALTER TABLE "diary_entries" DROP CONSTRAINT IF EXISTS "diary_entries_saved_meal_id_saved_meals_id_fk";
--> statement-breakpoint
ALTER TABLE "diary_entries" DROP COLUMN "saved_meal_id";