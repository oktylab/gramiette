CREATE TABLE "food_tables" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text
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
CREATE TABLE "plan_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"targets" jsonb,
	"source" text,
	"check_in" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_days_source_ck" CHECK ("plan_days"."source" in ('manual', 'setup', 'plan', 'checkin', 'break')),
	CONSTRAINT "plan_days_targets_ck" CHECK (("plan_days"."targets" is null) = ("plan_days"."source" is null)),
	CONSTRAINT "plan_days_not_empty_ck" CHECK (num_nonnulls("plan_days"."targets", "plan_days"."check_in") > 0)
);
--> statement-breakpoint
ALTER TABLE "foods" ADD COLUMN "barcodes" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "kept_foods" ADD CONSTRAINT "kept_foods_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kept_foods" ADD CONSTRAINT "kept_foods_food_id_foods_id_fk" FOREIGN KEY ("food_id") REFERENCES "public"."foods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_days" ADD CONSTRAINT "plan_days_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "plan_days_user_date_uq" ON "plan_days" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "foods_barcodes_idx" ON "foods" USING gin ("barcodes");--> statement-breakpoint
INSERT INTO "food_tables" ("id", "version")
SELECT DISTINCT ON ("source") "source", CASE WHEN "status" = 'done' THEN "source_version" END
FROM "import_runs" ORDER BY "source", "id" DESC;--> statement-breakpoint
UPDATE "foods" SET "barcodes" = "codes"."list" FROM (
	SELECT "food_id", jsonb_agg("barcode" ORDER BY "barcode") AS "list" FROM "food_barcodes" GROUP BY "food_id"
) AS "codes" WHERE "foods"."id" = "codes"."food_id";--> statement-breakpoint
INSERT INTO "kept_foods" ("user_id", "food_id", "starred_at", "servings")
SELECT coalesce("stars"."user_id", "own"."user_id"), coalesce("stars"."food_id", "own"."food_id"), "stars"."created_at", coalesce("own"."list", '[]'::jsonb)
FROM "favourite_foods" AS "stars" FULL JOIN (
	SELECT "user_id", "food_id", jsonb_agg(jsonb_build_object('id', "id", 'label', "label", 'quantity', "quantity", 'unit', "unit") ORDER BY "created_at") AS "list"
	FROM "user_servings" GROUP BY "user_id", "food_id"
) AS "own" ON "own"."user_id" = "stars"."user_id" AND "own"."food_id" = "stars"."food_id";--> statement-breakpoint
INSERT INTO "plan_days" ("id", "user_id", "date", "targets", "source", "check_in", "created_at")
SELECT coalesce("aim"."id", "told"."id"), coalesce("aim"."user_id", "told"."user_id"), coalesce("aim"."effective_from", "told"."date"), "aim"."targets", "aim"."source",
	CASE WHEN "told"."id" IS NOT NULL THEN jsonb_build_object('modelVersion', "told"."model_version", 'expenditure', "told"."expenditure", 'expenditureSd', "told"."expenditure_sd", 'tissueKg', "told"."tissue_kg", 'waterKg', "told"."water_kg", 'kgPerWeek', "told"."kg_per_week", 'verdict', "told"."verdict", 'basis', "told"."basis", 'status', "told"."status", 'previous', "told"."previous", 'proposed', "told"."proposed", 'applied', "told"."applied") END,
	coalesce("aim"."created_at", "told"."created_at")
FROM "nutrition_targets" AS "aim" FULL JOIN "check_ins" AS "told" ON "told"."user_id" = "aim"."user_id" AND "told"."date" = "aim"."effective_from";
