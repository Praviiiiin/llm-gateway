-- CreateTable
CREATE TABLE "LlmProviderAttempt" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LlmProviderAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LlmProviderAttempt_requestId_idx" ON "LlmProviderAttempt"("requestId");

-- CreateIndex
CREATE INDEX "LlmProviderAttempt_providerId_idx" ON "LlmProviderAttempt"("providerId");

-- CreateIndex
CREATE INDEX "LlmProviderAttempt_status_idx" ON "LlmProviderAttempt"("status");

-- CreateIndex
CREATE INDEX "LlmProviderAttempt_createdAt_idx" ON "LlmProviderAttempt"("createdAt");

-- AddForeignKey
ALTER TABLE "LlmProviderAttempt" ADD CONSTRAINT "LlmProviderAttempt_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "LlmRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LlmProviderAttempt" ADD CONSTRAINT "LlmProviderAttempt_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "LlmProvider"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
