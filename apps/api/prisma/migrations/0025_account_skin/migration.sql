ALTER TABLE "minecraft_accounts" ADD COLUMN "skinId" UUID;
ALTER TABLE "minecraft_accounts" ADD CONSTRAINT "minecraft_accounts_skinId_fkey" FOREIGN KEY ("skinId") REFERENCES "skins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- Existing skin choice moves to the account shown on the profile (or the first linked one).
UPDATE "minecraft_accounts" m SET "skinId" = u."activeSkinId"
FROM "users" u
WHERE m."userId" = u.id AND u."activeSkinId" IS NOT NULL
  AND m.id = COALESCE(u."displaySkinId", (SELECT id FROM "minecraft_accounts" WHERE "userId" = u.id ORDER BY "createdAt" LIMIT 1));
