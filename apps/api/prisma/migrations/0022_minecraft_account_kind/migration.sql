ALTER TABLE "minecraft_accounts" ADD COLUMN "kind" VARCHAR(12) NOT NULL DEFAULT 'manual';
UPDATE "minecraft_accounts" SET "kind" = 'microsoft' WHERE "verifiedAt" IS NOT NULL;
