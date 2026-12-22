ALTER TABLE "profiles" ADD COLUMN "username" text;--> statement-breakpoint
-- Reserve ~ for generated names when multiple emails share the same prefix.
WITH names AS (
  SELECT id, lower(split_part(email, '@', 1)) AS prefix,
    count(*) OVER (PARTITION BY lower(split_part(email, '@', 1))) AS copies
  FROM "user"
)
UPDATE profiles p SET username = CASE
  WHEN copies = 1 AND prefix ~ '^[a-z0-9_.+-]+$' THEN prefix
  ELSE 'staff~' || names.id END
FROM names WHERE p.user_id = names.id;--> statement-breakpoint
ALTER TABLE "profiles" ALTER COLUMN "username" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_username_unique" UNIQUE("username");