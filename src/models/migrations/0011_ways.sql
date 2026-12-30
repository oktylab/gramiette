CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"seconds" integer DEFAULT 0 NOT NULL,
	"going_since" timestamp with time zone,
	"kind" text,
	"distance_m" real,
	"climb_m" real,
	"outline" jsonb,
	"by_slope" jsonb,
	"track" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activities_kind_ck" CHECK ("activities"."kind" in ('walk', 'run', 'cycle')),
	CONSTRAINT "activities_clock_ck" CHECK ("activities"."finished_at" is null or "activities"."going_since" is null),
	CONSTRAINT "activities_figures_ck" CHECK ("activities"."seconds" >= 0 and "activities"."distance_m" >= 0 and "activities"."climb_m" >= 0),
	CONSTRAINT "activities_finished_ck" CHECK ("activities"."finished_at" is null or ("activities"."kind" is not null and "activities"."distance_m" is not null and "activities"."outline" is not null
        and "activities"."by_slope" is not null and "activities"."track" is not null)),
	CONSTRAINT "activities_track_ck" CHECK ("activities"."track" is null or (jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'lat')
        and jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'lon')
        and jsonb_array_length("activities"."track" -> 't') = jsonb_array_length("activities"."track" -> 'h')))
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_user_date_idx" ON "activities" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "activities_going_uq" ON "activities" USING btree ("user_id") WHERE "activities"."finished_at" is null;