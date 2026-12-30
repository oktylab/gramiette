-- a pause that still runs ends today: the targets that were to come back after it count from now on
WITH "running" AS (
	SELECT "pause"."user_id", "after"."id" AS "after_id", "after"."targets", "after"."source"
	FROM "plan_days" "pause"
	CROSS JOIN LATERAL (
		SELECT * FROM "plan_days" "later"
		WHERE "later"."user_id" = "pause"."user_id" AND "later"."date" > "pause"."date" AND "later"."targets" IS NOT NULL
		ORDER BY "later"."date" LIMIT 1
	) "after"
	WHERE "pause"."source" = 'break' AND "pause"."date" <= current_date AND "after"."date" > current_date
), "emptied" AS (
	UPDATE "plan_days" SET "targets" = NULL, "source" = NULL
	WHERE "id" IN (SELECT "after_id" FROM "running") AND "check_in" IS NOT NULL
), "removed" AS (
	DELETE FROM "plan_days" WHERE "id" IN (SELECT "after_id" FROM "running") AND "check_in" IS NULL
)
INSERT INTO "plan_days" ("user_id", "date", "targets", "source")
SELECT "user_id", current_date, "targets", "source" FROM "running"
ON CONFLICT ("user_id", "date") DO UPDATE SET "targets" = excluded."targets", "source" = excluded."source";
