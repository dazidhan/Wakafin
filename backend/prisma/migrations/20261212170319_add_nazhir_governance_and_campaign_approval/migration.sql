-- CreateEnum
CREATE TYPE "NazhirOrgType" AS ENUM ('DKM_MASJID', 'YAYASAN', 'LEMBAGA_WAKAF');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CampaignStatus" ADD VALUE 'MENUNGGU_PERSETUJUAN';
ALTER TYPE "CampaignStatus" ADD VALUE 'DITOLAK';

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "created_by_id" UUID,
ADD COLUMN     "review_note" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMPTZ(6),
ADD COLUMN     "reviewed_by_id" UUID;

-- CreateTable
CREATE TABLE "nazhir_applications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "organization_name" VARCHAR(160) NOT NULL,
    "organization_type" "NazhirOrgType" NOT NULL,
    "legal_number" VARCHAR(120) NOT NULL,
    "province" VARCHAR(100) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "address" TEXT NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "profile_summary" TEXT NOT NULL,
    "legal_document_url" TEXT NOT NULL,
    "integrity_accepted" BOOLEAN NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "review_note" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "nazhir_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "nazhir_applications_status_created_at_idx" ON "nazhir_applications"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "nazhir_applications_user_id_created_at_idx" ON "nazhir_applications"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "campaigns_created_by_id_status_idx" ON "campaigns"("created_by_id", "status");

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nazhir_applications" ADD CONSTRAINT "nazhir_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nazhir_applications" ADD CONSTRAINT "nazhir_applications_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
