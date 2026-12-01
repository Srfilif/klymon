ALTER TABLE "cosmetics" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "welcome_grants" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "cosmeticIds" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "welcome_grants_pkey" PRIMARY KEY ("id")
);
