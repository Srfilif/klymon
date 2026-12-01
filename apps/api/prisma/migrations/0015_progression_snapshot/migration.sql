-- CreateTable
CREATE TABLE "progression_snapshots" (
    "userId" UUID NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "progression_snapshots_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "progression_snapshots" ADD CONSTRAINT "progression_snapshots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

