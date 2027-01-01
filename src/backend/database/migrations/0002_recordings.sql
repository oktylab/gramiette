CREATE TABLE "recordings" (
	"activity_id" uuid NOT NULL,
	"source" text NOT NULL,
	"user_id" uuid NOT NULL,
	"readings" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recordings_activity_id_source_pk" PRIMARY KEY("activity_id","source"),
	CONSTRAINT "recordings_source_ck" CHECK ("recordings"."source" in ('clock', 'sensors', 'geomagneticField', 'gps', 'network', 'compass', 'pressure', 'nmea'))
);
--> statement-breakpoint
ALTER TABLE "recordings" ADD CONSTRAINT "recordings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;