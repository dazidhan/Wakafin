-- AlterTable
ALTER TABLE "certificates" ALTER COLUMN "package_qty" DROP NOT NULL;

-- AlterTable
ALTER TABLE "donations" ALTER COLUMN "package_qty" DROP NOT NULL;
