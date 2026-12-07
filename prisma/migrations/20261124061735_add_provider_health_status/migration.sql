-- CreateEnum
CREATE TYPE "ProviderHealthStatus" AS ENUM ('UNKNOWN', 'HEALTHY', 'UNHEALTHY');

-- AlterTable
ALTER TABLE "LlmProvider" ADD COLUMN     "healthStatus" "ProviderHealthStatus" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "lastHealthCheckAt" TIMESTAMP(3),
ADD COLUMN     "lastHealthError" TEXT;
