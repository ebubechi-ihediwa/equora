-- AlterEnum
ALTER TYPE "AssetClass" ADD VALUE 'PROJECT';

-- AlterTable
ALTER TABLE "companies" ADD COLUMN     "payoutAddress" TEXT;
