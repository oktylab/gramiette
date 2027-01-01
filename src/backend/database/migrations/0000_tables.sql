CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"seconds" integer DEFAULT 0 NOT NULL,
	"going_since" timestamp with time zone,
	"kind" text GENERATED ALWAYS AS (data ->> 'kind') STORED,
	"data" jsonb,
	"detail" jsonb,
	"from_app" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activities_from_app_ck" CHECK ("activities"."from_app" in ('fitotrack', 'gpx')),
	CONSTRAINT "activities_seconds_ck" CHECK ("activities"."seconds" >= 0),
	CONSTRAINT "activities_clock_ck" CHECK ("activities"."finished_at" is null or "activities"."going_since" is null),
	CONSTRAINT "activities_finished_ck" CHECK ("activities"."finished_at" is null or "activities"."data" is not null),
	CONSTRAINT "activities_way_ck" CHECK ("activities"."finished_at" is null or "activities"."kind" not in ('foot', 'bike') or "activities"."detail" is not null)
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
	"part_of" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diary_amount_ck" CHECK ("diary_entries"."amount" > 0),
	CONSTRAINT "diary_equivalent_unit_ck" CHECK ("diary_entries"."equivalent_unit" in ('g', 'ml')),
	CONSTRAINT "diary_source_kind_ck" CHECK ("diary_entries"."source_kind" in ('search', 'barcode', 'recent', 'favourite', 'custom', 'recipe', 'copy', 'drink'))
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
	"icon" text DEFAULT 'dish' NOT NULL,
	"barcode" text,
	"barcodes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"countries" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"search_text" text NOT NULL,
	"basis_unit" text NOT NULL,
	"nutrients" jsonb NOT NULL,
	"nutrient_flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"density" real,
	"servings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"default_serving_id" text,
	"package_quantity" real,
	"package_unit" text,
	"recipe" jsonb,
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
	"license" text,
	"attribution" text NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "foods_source_ck" CHECK ("foods"."source" in ('usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda', 'off', 'csv', 'user', 'recipe')),
	CONSTRAINT "foods_basis_unit_ck" CHECK ("foods"."basis_unit" in ('g', 'ml', 'serving')),
	CONSTRAINT "foods_package_unit_ck" CHECK ("foods"."package_unit" in ('g', 'ml')),
	CONSTRAINT "foods_recipe_ck" CHECK (("foods"."source" = 'recipe') = ("foods"."recipe" is not null))
);
--> statement-breakpoint
CREATE TABLE "food_tables" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text,
	CONSTRAINT "food_tables_id_ck" CHECK ("food_tables"."id" in ('usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda'))
);
--> statement-breakpoint
CREATE TABLE "kept_foods" (
	"user_id" uuid NOT NULL,
	"food_id" uuid NOT NULL,
	"starred_at" timestamp with time zone,
	"servings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "kept_foods_user_id_food_id_pk" PRIMARY KEY("user_id","food_id")
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"data" text NOT NULL,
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
	"recent_searches" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_sex_ck" CHECK ("profiles"."sex" in ('male', 'female', 'other')),
	CONSTRAINT "profiles_calc_as_ck" CHECK ("profiles"."calc_as" in ('male', 'female')),
	CONSTRAINT "profiles_everyday_ck" CHECK ("profiles"."everyday" in ('lying', 'sitting', 'mixed', 'active', 'heavy')),
	CONSTRAINT "profiles_life_stage_ck" CHECK ("profiles"."life_stage" in ('none', 'pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2')),
	CONSTRAINT "profiles_theme_ck" CHECK ("profiles"."theme" in ('system', 'dark', 'light')),
	CONSTRAINT "profiles_unit_system_ck" CHECK ("profiles"."unit_system" in ('metric', 'imperial')),
	CONSTRAINT "profiles_energy_unit_ck" CHECK ("profiles"."energy_unit" in ('kcal', 'kj')),
	CONSTRAINT "profiles_birth_year_ck" CHECK ("profiles"."birth_year" between 1900 and 2100),
	CONSTRAINT "profiles_height_ck" CHECK ("profiles"."height_cm" between 50 and 260),
	CONSTRAINT "profiles_training_days_ck" CHECK ("profiles"."training_days" between 0 and 7),
	CONSTRAINT "profiles_resting_kcal_ck" CHECK ("profiles"."measured_resting_kcal" between 600 and 5000),
	CONSTRAINT "profiles_activity_factor_ck" CHECK ("profiles"."activity_factor" between 1.1 and 2.5)
);
--> statement-breakpoint
CREATE TABLE "records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"kind" text GENERATED ALWAYS AS (data ->> 'kind') STORED NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_part_of_foods_id_fk" FOREIGN KEY ("part_of") REFERENCES "public"."foods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "foods" ADD CONSTRAINT "foods_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kept_foods" ADD CONSTRAINT "kept_foods_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kept_foods" ADD CONSTRAINT "kept_foods_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_user_date_idx" ON "activities" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "activities_going_uq" ON "activities" USING btree ("user_id") WHERE "activities"."finished_at" is null;--> statement-breakpoint
CREATE INDEX "diary_user_date_idx" ON "diary_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "diary_user_food_idx" ON "diary_entries" USING btree ("user_id","food_id");--> statement-breakpoint
CREATE UNIQUE INDEX "foods_source_uq" ON "foods" USING btree ("source","source_id");--> statement-breakpoint
CREATE INDEX "foods_owner_idx" ON "foods" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "foods_barcodes_idx" ON "foods" USING gin ("barcodes");--> statement-breakpoint
CREATE INDEX "foods_search_trgm" ON "foods" USING gin ("search_text" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "photos_user_idx" ON "photos" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "records_user_kind_date_uq" ON "records" USING btree ("user_id","kind","date");