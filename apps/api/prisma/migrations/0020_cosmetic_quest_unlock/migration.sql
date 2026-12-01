-- Items unlocked by a quest can never be claimed from the store.
ALTER TABLE "cosmetics" ADD COLUMN "questUnlock" VARCHAR(64);
UPDATE "cosmetics" SET "questUnlock" = 'ach-pioneer' WHERE "id" IN ('cape-founder-aurora', 'profile-pioneer-banner');
UPDATE "cosmetics" SET "questUnlock" = 'ach-collector-15' WHERE "id" = 'wings-void-collector';

-- Legacy seed items the launcher catalog does not define: hide from the store (owners keep them).
UPDATE "cosmetics" SET "active" = false WHERE "id" IN ('cape-ember', 'hat-top-hat', 'pet-wisp', 'trail-sparkle');

-- Level gate enforced by the server (mirrors the launcher catalog).
ALTER TABLE "cosmetics" ADD COLUMN "minLevel" INTEGER NOT NULL DEFAULT 1;
UPDATE "cosmetics" SET "minLevel" = 8 WHERE "id" = 'cape-void-tide';
UPDATE "cosmetics" SET "minLevel" = 10 WHERE "id" = 'wings-ember-drake';
UPDATE "cosmetics" SET "minLevel" = 12 WHERE "id" = 'hat-golden-crown';
UPDATE "cosmetics" SET "minLevel" = 15 WHERE "id" = 'particles-dragon-breath';
UPDATE "cosmetics" SET "minLevel" = 9 WHERE "id" = 'aura-warden-pulse';
UPDATE "cosmetics" SET "minLevel" = 11 WHERE "id" = 'pet-allay-wisp';
UPDATE "cosmetics" SET "minLevel" = 14 WHERE "id" = 'entrance-totem-flash';
