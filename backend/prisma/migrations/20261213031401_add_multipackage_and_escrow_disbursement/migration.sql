-- CreateEnum
CREATE TYPE "DisbursementStatus" AS ENUM ('PENDING', 'DISBURSED', 'REJECTED');

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "unit_packages" JSONB;

-- AlterTable
ALTER TABLE "certificates" ADD COLUMN     "package_label" VARCHAR(120);

-- AlterTable
ALTER TABLE "donations" ADD COLUMN     "package_label" VARCHAR(120);

-- AlterTable
ALTER TABLE "nazhir_applications" ADD COLUMN     "bank_account_holder" VARCHAR(160),
ADD COLUMN     "bank_account_number" VARCHAR(60),
ADD COLUMN     "bank_name" VARCHAR(100);

-- CreateTable
CREATE TABLE "disbursement_requests" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "requested_by_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "purpose" TEXT NOT NULL,
    "bank_name" VARCHAR(100) NOT NULL,
    "bank_account_number" VARCHAR(60) NOT NULL,
    "bank_account_holder" VARCHAR(160) NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'PENDING',
    "transfer_proof_url" TEXT,
    "review_note" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "disbursement_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "disbursement_requests_status_created_at_idx" ON "disbursement_requests"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "disbursement_requests_campaign_id_status_idx" ON "disbursement_requests"("campaign_id", "status");

-- AddForeignKey
ALTER TABLE "disbursement_requests" ADD CONSTRAINT "disbursement_requests_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursement_requests" ADD CONSTRAINT "disbursement_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursement_requests" ADD CONSTRAINT "disbursement_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
