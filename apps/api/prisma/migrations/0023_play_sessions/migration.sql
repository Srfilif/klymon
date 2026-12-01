CREATE TABLE "play_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "clientId" VARCHAR(40) NOT NULL,
    "accountUuid" VARCHAR(36) NOT NULL,
    "accountName" VARCHAR(16) NOT NULL,
    "accountKind" VARCHAR(12) NOT NULL,
    "instance" VARCHAR(80) NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "seconds" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "play_sessions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "play_sessions_userId_clientId_key" ON "play_sessions"("userId", "clientId");
CREATE INDEX "play_sessions_userId_startedAt_idx" ON "play_sessions"("userId", "startedAt");
ALTER TABLE "play_sessions" ADD CONSTRAINT "play_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
