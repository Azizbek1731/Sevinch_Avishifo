-- AlterTable
ALTER TABLE "LabOrder" ADD COLUMN "amendBefore" JSONB;

-- CreateTable
CREATE TABLE "LabOrderAmendment" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "diff" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabOrderAmendment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LabOrderAmendment_clinicId_orderId_idx" ON "LabOrderAmendment"("clinicId", "orderId");

-- AddForeignKey
ALTER TABLE "LabOrderAmendment" ADD CONSTRAINT "LabOrderAmendment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "LabOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
