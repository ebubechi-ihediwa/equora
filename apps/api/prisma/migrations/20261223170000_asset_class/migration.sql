-- CreateEnum
CREATE TYPE "AssetClass" AS ENUM ('EQUITY', 'COMMODITY');

-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "assetClass" "AssetClass" NOT NULL DEFAULT 'EQUITY';
