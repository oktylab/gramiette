-- how the search finds a word that was typed wrong
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE TABLE "body_measurements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"source" text DEFAULT 'typed' NOT NULL,
	"source_app" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"value" real NOT NULL,
	CONSTRAINT "body_measurements_source_ck" CHECK ("body_measurements"."source" in ('typed', 'health')),
	CONSTRAINT "body_measurements_ck" CHECK ("body_measurements"."value" > 0 and "body_measurements"."value" <= 400)
);
--> statement-breakpoint
CREATE TABLE "body_weights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"source" text DEFAULT 'typed' NOT NULL,
	"source_app" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"weight_kg" real NOT NULL,
	"note" text,
	CONSTRAINT "body_weights_source_ck" CHECK ("body_weights"."source" in ('typed', 'health')),
	CONSTRAINT "body_weights_ck" CHECK ("body_weights"."weight_kg" between 20 and 500)
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"goal_id" uuid,
	"model_version" integer NOT NULL,
	"expenditure" integer NOT NULL,
	"expenditure_sd" integer NOT NULL,
	"tissue_kg" real,
	"water_kg" real,
	"kg_per_week" real,
	"verdict" text NOT NULL,
	"basis" jsonb NOT NULL,
	"status" text NOT NULL,
	"previous" jsonb NOT NULL,
	"proposed" jsonb NOT NULL,
	"applied" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "days" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"note" text,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "days_user_id_date_pk" PRIMARY KEY("user_id","date"),
	CONSTRAINT "days_status_ck" CHECK ("days"."status" in ('complete', 'partial', 'fast'))
);
--> statement-breakpoint
CREATE TABLE "diary_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"meal_slot" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"amount" real NOT NULL,
	"unit" text NOT NULL,
	"estimated" boolean DEFAULT false NOT NULL,
	"note" text,
	"nutrients" jsonb NOT NULL,
	"nutrient_flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"equivalent_quantity" real,
	"equivalent_unit" text,
	"source_kind" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"food_id" uuid,
	"recipe_id" uuid,
	"saved_meal_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diary_amount_ck" CHECK ("diary_entries"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "favourite_foods" (
	"food_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourite_foods_user_id_food_id_pk" PRIMARY KEY("user_id","food_id")
);
--> statement-breakpoint
CREATE TABLE "food_barcodes" (
	"food_id" uuid NOT NULL,
	"barcode" text NOT NULL,
	CONSTRAINT "food_barcodes_barcode_food_id_pk" PRIMARY KEY("barcode","food_id")
);
--> statement-breakpoint
CREATE TABLE "foods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by" uuid,
	"archived_at" timestamp with time zone,
	"name" text NOT NULL,
	"names" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"brand" text,
	"category" text,
	"barcode" text,
	"search_text" text NOT NULL,
	"basis_unit" text NOT NULL,
	"nutrients" jsonb NOT NULL,
	"nutrient_flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"density" real,
	"servings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"default_serving_id" text,
	"package_quantity" real,
	"package_unit" text,
	"ingredients_text" text,
	"image_url" text,
	"image_license" text,
	"scores" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"completeness" real DEFAULT 0 NOT NULL,
	"quality_flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"source_url" text,
	"source_updated_at" timestamp with time zone,
	"language" text,
	"license" text NOT NULL,
	"attribution" text NOT NULL,
	"import_run_id" integer,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"started_on" date NOT NULL,
	"ended_on" date,
	"start_kg" real,
	"target_kg" real,
	"pace" text,
	"pct_per_week" real DEFAULT 0 NOT NULL,
	"kg_per_week" real,
	"reach_on" date,
	"kcal_per_day" integer,
	"taper" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goals_kind_ck" CHECK ("goals"."kind" in ('lose', 'maintain', 'gain', 'recomp')),
	CONSTRAINT "goals_pace_choice_ck" CHECK ("goals"."pace" in ('easy', 'normal', 'fast', 'custom')),
	CONSTRAINT "goals_dates_ck" CHECK ("goals"."ended_on" >= "goals"."started_on"),
	CONSTRAINT "goals_pace_ck" CHECK (sign("goals"."pct_per_week") = case "goals"."kind" when 'gain' then 1 when 'maintain' then 0 else -1 end),
	CONSTRAINT "goals_own_pace_ck" CHECK (num_nonnulls("goals"."kcal_per_day", "goals"."kg_per_week") < 2 and ("goals"."reach_on" is null or num_nulls("goals"."kg_per_week", "goals"."target_kg") = 0))
);
--> statement-breakpoint
CREATE TABLE "import_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"source_version" text,
	"file_name" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text DEFAULT 'running' NOT NULL,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "nutrition_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"effective_from" date NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"targets" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"sex" text,
	"calc_as" text,
	"birth_year" integer,
	"height_cm" real,
	"life_stage" text DEFAULT 'none' NOT NULL,
	"everyday" text,
	"training_days" integer,
	"activity_factor" real,
	"measured_resting_kcal" integer,
	"locale" text DEFAULT 'en' NOT NULL,
	"theme" text DEFAULT 'system' NOT NULL,
	"unit_system" text DEFAULT 'metric' NOT NULL,
	"energy_unit" text DEFAULT 'kcal' NOT NULL,
	"settings" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_sex_ck" CHECK ("profiles"."sex" in ('male', 'female', 'other')),
	CONSTRAINT "profiles_everyday_ck" CHECK ("profiles"."everyday" in ('lying', 'sitting', 'mixed', 'active', 'heavy')),
	CONSTRAINT "profiles_life_stage_ck" CHECK ("profiles"."life_stage" in ('none', 'pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2')),
	CONSTRAINT "profiles_facts_ck" CHECK ("profiles"."birth_year" between 1900 and 2100 and "profiles"."height_cm" between 50 and 260 and "profiles"."training_days" between 0 and 7),
	CONSTRAINT "profiles_activity_factor_ck" CHECK ("profiles"."activity_factor" between 1.1 and 2.5)
);
--> statement-breakpoint
CREATE TABLE "recent_searches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"query" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipe_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"amount" real NOT NULL,
	"unit" text NOT NULL,
	"food_id" uuid,
	"ingredient_recipe_id" uuid,
	"snapshot" jsonb NOT NULL,
	CONSTRAINT "recipe_ingredients_what_ck" CHECK (num_nonnulls("recipe_ingredients"."food_id", "recipe_ingredients"."ingredient_recipe_id") <= 1)
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"notes" text,
	"servings" real DEFAULT 1 NOT NULL,
	"cooked_weight_g" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"items" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplement_ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplement_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"form" text,
	"amount" real,
	"unit" text,
	"notes" text,
	"amount_basis" text NOT NULL,
	"nutrient_code" text,
	"elemental_amount" real,
	"elemental_source" text
);
--> statement-breakpoint
CREATE TABLE "supplement_intakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"supplement_id" uuid,
	"snapshot" jsonb NOT NULL,
	"date" date NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	"scheduled_time" text,
	"servings" real NOT NULL,
	"notes" text,
	"nutrients" jsonb NOT NULL,
	"nutrient_flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"counts_toward_totals" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supplements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid,
	"name" text NOT NULL,
	"brand" text,
	"form" text DEFAULT 'other' NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"barcode" text,
	"search_text" text NOT NULL,
	"serving_quantity" real DEFAULT 1 NOT NULL,
	"serving_unit" text DEFAULT 'serving' NOT NULL,
	"serving_weight_g" real,
	"servings_per_container" real,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"source_url" text,
	"license" text NOT NULL,
	"attribution" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_servings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"food_id" uuid NOT NULL,
	"label" text NOT NULL,
	"quantity" real NOT NULL,
	"unit" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_supplements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"supplement_id" uuid NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"schedule" jsonb,
	"past" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"favourite" boolean DEFAULT false NOT NULL,
	"counts_toward_totals" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "body_measurements" ADD CONSTRAINT "body_measurements_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "body_weights" ADD CONSTRAINT "body_weights_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "days" ADD CONSTRAINT "days_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_saved_meal_id_saved_meals_id_fk" FOREIGN KEY ("saved_meal_id") REFERENCES "public"."saved_meals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favourite_foods" ADD CONSTRAINT "favourite_foods_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favourite_foods" ADD CONSTRAINT "favourite_foods_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_barcodes" ADD CONSTRAINT "food_barcodes_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "foods" ADD CONSTRAINT "foods_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "foods" ADD CONSTRAINT "foods_import_run_id_import_runs_id_fk" FOREIGN KEY ("import_run_id") REFERENCES "public"."import_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nutrition_targets" ADD CONSTRAINT "nutrition_targets_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recent_searches" ADD CONSTRAINT "recent_searches_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_ingredient_recipe_id_recipes_id_fk" FOREIGN KEY ("ingredient_recipe_id") REFERENCES "public"."recipes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_meals" ADD CONSTRAINT "saved_meals_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_ingredients" ADD CONSTRAINT "supplement_ingredients_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_intakes" ADD CONSTRAINT "supplement_intakes_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplement_intakes" ADD CONSTRAINT "supplement_intakes_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplements" ADD CONSTRAINT "supplements_owner_id_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_servings" ADD CONSTRAINT "user_servings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_servings" ADD CONSTRAINT "user_servings_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_supplements" ADD CONSTRAINT "user_supplements_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_supplements" ADD CONSTRAINT "user_supplements_supplement_id_supplements_id_fk" FOREIGN KEY ("supplement_id") REFERENCES "public"."supplements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "body_measurements_user_date_kind_uq" ON "body_measurements" USING btree ("user_id","date","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "body_weights_user_date_uq" ON "body_weights" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_user_date_uq" ON "check_ins" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "diary_user_date_idx" ON "diary_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "diary_user_food_idx" ON "diary_entries" USING btree ("user_id","food_id");--> statement-breakpoint
CREATE UNIQUE INDEX "foods_source_uq" ON "foods" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "foods_owner_idx" ON "foods" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "foods_search_trgm" ON "foods" USING gin ("search_text" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "goals_user_idx" ON "goals" USING btree ("user_id","started_on");--> statement-breakpoint
CREATE UNIQUE INDEX "goals_open_uq" ON "goals" USING btree ("user_id") WHERE "goals"."ended_on" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "targets_user_date_uq" ON "nutrition_targets" USING btree ("user_id","effective_from");--> statement-breakpoint
CREATE UNIQUE INDEX "recent_searches_uq" ON "recent_searches" USING btree ("user_id","query");--> statement-breakpoint
CREATE INDEX "recipe_ingredients_recipe_idx" ON "recipe_ingredients" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "recipes_user_idx" ON "recipes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "saved_meals_user_idx" ON "saved_meals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "supplement_ingredients_supp_idx" ON "supplement_ingredients" USING btree ("supplement_id");--> statement-breakpoint
CREATE INDEX "intakes_user_date_idx" ON "supplement_intakes" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "supplements_source_uq" ON "supplements" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "supplements_owner_idx" ON "supplements" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "supplements_barcode_idx" ON "supplements" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "supplements_search_trgm" ON "supplements" USING gin ("search_text" gin_trgm_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "user_servings_uq" ON "user_servings" USING btree ("user_id","food_id","label");--> statement-breakpoint
CREATE UNIQUE INDEX "user_supplements_uq" ON "user_supplements" USING btree ("user_id","supplement_id");