-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "location_name" VARCHAR(160),
ADD COLUMN     "longitude" DOUBLE PRECISION;
