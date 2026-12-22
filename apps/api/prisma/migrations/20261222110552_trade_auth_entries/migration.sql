-- AlterTable
ALTER TABLE "trades" ADD COLUMN     "authEntries" JSONB,
ADD COLUMN     "buyerSignature" TEXT,
ADD COLUMN     "sellerSignature" TEXT,
ADD COLUMN     "validUntilLedger" INTEGER;
