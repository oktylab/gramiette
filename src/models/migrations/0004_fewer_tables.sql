CREATE TABLE "body_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"kind" text NOT NULL,
	"value" real NOT NULL,
	"note" text,
	"source" text DEFAULT 'typed' NOT NULL,
	"source_app" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "body_readings_source_ck" CHECK ("body_readings"."source" in ('typed', 'health')),
	CONSTRAINT "body_readings_value_ck" CHECK (case "body_readings"."kind" when 'weight' then "body_readings"."value" between 20 and 500 else "body_readings"."value" > 0 and "body_readings"."value" <= 400 end)
);
--> statement-breakpoint
ALTER TABLE "diary_entries" ADD COLUMN "part_of" uuid;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "recent_searches" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "split" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "recipes" ADD COLUMN "ingredients" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "supplements" ADD COLUMN "ingredients" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "body_readings" ADD CONSTRAINT "body_readings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "body_readings_user_kind_date_uq" ON "body_readings" USING btree ("user_id","kind","date");--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_part_of_recipes_id_fk" FOREIGN KEY ("part_of") REFERENCES "public"."recipes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
INSERT INTO "body_readings" ("id", "user_id", "date", "kind", "value", "note", "source", "source_app", "created_at")
SELECT "id", "user_id", "date", 'weight', "weight_kg", "note", "source", "source_app", "created_at" FROM "body_weights"
UNION ALL
SELECT "id", "user_id", "date", "kind", "value", NULL, "source", "source_app", "created_at" FROM "body_measurements";--> statement-breakpoint
UPDATE "recipes" SET "ingredients" = "lines"."list" FROM (
	SELECT "recipe_id", jsonb_agg(jsonb_build_object('foodId', "food_id", 'recipeId', "ingredient_recipe_id", 'amount', "amount", 'unit', "unit", 'snapshot', "snapshot") ORDER BY "position") AS "list"
	FROM "recipe_ingredients" GROUP BY "recipe_id"
) AS "lines" WHERE "recipes"."id" = "lines"."recipe_id";--> statement-breakpoint
INSERT INTO "recipes" ("id", "user_id", "name", "servings", "split", "ingredients", "created_at", "updated_at")
SELECT "id", "user_id", "name", 1, true, (
	SELECT coalesce(jsonb_agg(jsonb_build_object('foodId', "item" -> 'foodId', 'recipeId', "item" -> 'recipeId', 'amount', "item" -> 'amount', 'unit', "item" -> 'unit', 'snapshot', "item" -> 'snapshot' || jsonb_build_object('name', "item" -> 'name')) ORDER BY "place"), '[]'::jsonb)
	FROM jsonb_array_elements("items") WITH ORDINALITY AS "listed" ("item", "place")
), "created_at", "created_at" FROM "saved_meals";--> statement-breakpoint
UPDATE "diary_entries" SET "part_of" = "saved_meal_id" WHERE "saved_meal_id" IS NOT NULL;--> statement-breakpoint
UPDATE "supplements" SET "ingredients" = "lines"."list" FROM (
	SELECT "supplement_id", jsonb_agg(jsonb_build_object('name', "name", 'form', "form", 'amount', "amount", 'unit', "unit", 'notes', "notes", 'amountBasis', "amount_basis", 'nutrientCode', "nutrient_code", 'elementalAmount', "elemental_amount", 'elementalSource', "elemental_source") ORDER BY "position") AS "list"
	FROM "supplement_ingredients" GROUP BY "supplement_id"
) AS "lines" WHERE "supplements"."id" = "lines"."supplement_id";--> statement-breakpoint
UPDATE "profiles" SET "recent_searches" = "searches"."list" FROM (
	SELECT "user_id", jsonb_agg("query" ORDER BY "created_at" DESC) AS "list" FROM "recent_searches" GROUP BY "user_id"
) AS "searches" WHERE "profiles"."id" = "searches"."user_id";
