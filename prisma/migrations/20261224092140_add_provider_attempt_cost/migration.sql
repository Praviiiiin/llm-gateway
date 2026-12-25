-- AlterTable
ALTER TABLE "LlmProviderAttempt" ADD COLUMN     "estimatedCost" DECIMAL(18,12);

-- AlterTable
ALTER TABLE "LlmRequest" ALTER COLUMN "estimatedCost" SET DATA TYPE DECIMAL(18,12);
