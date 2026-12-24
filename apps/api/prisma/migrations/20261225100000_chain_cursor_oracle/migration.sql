-- CreateTable
CREATE TABLE "chain_cursors" (
    "key" TEXT NOT NULL,
    "ledger" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chain_cursors_pkey" PRIMARY KEY ("key")
);

-- AlterTable
ALTER TABLE "equity_offerings" ADD COLUMN "oracleSymbol" TEXT, ADD COLUMN "oracleDivisor" TEXT;
