-- AlterTable
ALTER TABLE "users" ADD COLUMN     "activeSkinId" UUID;

-- CreateTable
CREATE TABLE "skins" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "model" VARCHAR(8) NOT NULL DEFAULT 'classic',
    "visibility" VARCHAR(8) NOT NULL DEFAULT 'private',
    "texture" BYTEA NOT NULL,
    "sha256" VARCHAR(64) NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "skins_ownerId_idx" ON "skins"("ownerId");

-- CreateIndex
CREATE INDEX "skins_visibility_createdAt_idx" ON "skins"("visibility", "createdAt");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_activeSkinId_fkey" FOREIGN KEY ("activeSkinId") REFERENCES "skins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skins" ADD CONSTRAINT "skins_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

