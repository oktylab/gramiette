CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"kind" text NOT NULL,
	"name" text,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"seconds" integer DEFAULT 0 NOT NULL,
	"going_since" timestamp with time zone,
	"distance_m" real,
	"climb_m" real,
	"detail" jsonb NOT NULL,
	"track" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activities_kind_ck" CHECK ("activities"."kind" in ('walk', 'run', 'cycle', 'hike', 'skate', 'row', 'gym', 'pushups', 'pullups', 'rope', 'trampoline', 'swim', 'treadmill', 'other')),
	CONSTRAINT "activities_clock_ck" CHECK ("activities"."finished_at" is null or "activities"."going_since" is null),
	CONSTRAINT "activities_figures_ck" CHECK ("activities"."seconds" >= 0 and "activities"."distance_m" >= 0 and "activities"."climb_m" >= 0),
	CONSTRAINT "activities_detail_ck" CHECK (jsonb_typeof("activities"."detail" -> 'v') is not distinct from 'number' and "activities"."detail" ->> 'way' is not null
        and not jsonb_path_exists("activities"."detail", '$.exercises[*].sets[*] ? (!(@.kg.type() == "number") || !(@.times.type() == "number"))')
        and not jsonb_path_exists("activities"."detail", '$.** ? (@.type() == "number" && @ < 0)')),
	CONSTRAINT "activities_track_ck" CHECK ("activities"."track" is null or (jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'lat')
        and jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'lon')
        and jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'h')))
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_user_date_idx" ON "activities" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "activities_going_uq" ON "activities" USING btree ("user_id") WHERE "activities"."finished_at" is null;