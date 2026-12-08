-- CreateEnum
CREATE TYPE "Role" AS ENUM ('WAKIF', 'NAZHIR');

-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('PENGGALANGAN', 'TERDANAI', 'AKTIF', 'DITUTUP');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SETTLEMENT', 'EXPIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "LedgerType" AS ENUM ('MASUK', 'KELUAR');

-- CreateEnum
CREATE TYPE "MilestonePhase" AS ENUM ('PENGADAAN', 'AKTIF', 'PEMELIHARAAN', 'PENUTUPAN');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255),
    "google_id" VARCHAR(255),
    "role" "Role" NOT NULL DEFAULT 'WAKIF',
    "province" VARCHAR(100),
    "city" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" TEXT NOT NULL,
    "banner_url" TEXT NOT NULL,
    "target_amount" BIGINT NOT NULL,
    "collected_amount" BIGINT NOT NULL DEFAULT 0,
    "unit_name" VARCHAR(100) NOT NULL,
    "unit_price" BIGINT NOT NULL,
    "status" "CampaignStatus" NOT NULL DEFAULT 'PENGGALANGAN',
    "deadline" TIMESTAMPTZ(6) NOT NULL,
    "closure_note" TEXT,
    "nazhir_contact" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donations" (
    "id" UUID NOT NULL,
    "order_id" VARCHAR(100) NOT NULL,
    "user_id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "package_qty" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL,
    "is_anonymous" BOOLEAN NOT NULL DEFAULT false,
    "ikrar_accepted" BOOLEAN NOT NULL,
    "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "snap_token" VARCHAR(255),
    "paid_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" UUID NOT NULL,
    "donation_id" UUID NOT NULL,
    "certificate_code" VARCHAR(64) NOT NULL,
    "wakif_name" VARCHAR(120) NOT NULL,
    "amount" BIGINT NOT NULL,
    "package_qty" INTEGER NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "donation_id" UUID,
    "type" "LedgerType" NOT NULL,
    "amount" BIGINT NOT NULL,
    "description" TEXT NOT NULL,
    "receipt_url" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_milestones" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "phase" "MilestonePhase" NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "photo_url" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asset_milestones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "campaigns_slug_key" ON "campaigns"("slug");

-- CreateIndex
CREATE INDEX "campaigns_status_created_at_idx" ON "campaigns"("status", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "donations_order_id_key" ON "donations"("order_id");

-- CreateIndex
CREATE INDEX "donations_campaign_id_payment_status_idx" ON "donations"("campaign_id", "payment_status");

-- CreateIndex
CREATE INDEX "donations_user_id_created_at_idx" ON "donations"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "donations_payment_status_paid_at_idx" ON "donations"("payment_status", "paid_at");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_donation_id_key" ON "certificates"("donation_id");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_certificate_code_key" ON "certificates"("certificate_code");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_donation_id_key" ON "ledger_entries"("donation_id");

-- CreateIndex
CREATE INDEX "ledger_entries_campaign_id_type_created_at_idx" ON "ledger_entries"("campaign_id", "type", "created_at" DESC);

-- CreateIndex
CREATE INDEX "asset_milestones_campaign_id_created_at_idx" ON "asset_milestones"("campaign_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_donation_id_fkey" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_donation_id_fkey" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_milestones" ADD CONSTRAINT "asset_milestones_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
