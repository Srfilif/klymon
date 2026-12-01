-- CreateTable
CREATE TABLE "quest_claims" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "questId" VARCHAR(64) NOT NULL,
    "status" VARCHAR(8) NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "handledAt" TIMESTAMP(3),

    CONSTRAINT "quest_claims_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quest_claims_userId_status_idx" ON "quest_claims"("userId", "status");

-- AddForeignKey
ALTER TABLE "quest_claims" ADD CONSTRAINT "quest_claims_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

